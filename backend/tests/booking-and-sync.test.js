import test from "node:test";
import assert from "node:assert/strict";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET_KEY = "test-jwt-secret-key";

const { default: doctorModel } = await import("../models/doctorModel.js");
const { default: userModel } = await import("../models/userModel.js");
const { default: appointmentModel } = await import("../models/appointmentModel.js");
const { bookAppointment, isValidSlotKey } = await import("../controllers/userController.js");
const { enrichAppointmentsWithLatestMedia } = await import("../utils/enrichAppointments.js");

const createMockRes = () => ({
  body: null,
  json(payload) {
    this.body = payload;
    return this;
  },
});

const wrapSelect = (result) => ({
  select: async () => result,
});

test("isValidSlotKey validates clean date/time formats and rejects key injection", () => {
  assert.equal(isValidSlotKey("24_12_2026", "10:30 AM"), true);
  assert.equal(isValidSlotKey("5_1_2027", "04:00 PM"), true);
  assert.equal(isValidSlotKey("24_12_2026.$ne", "10:30 AM"), false);
  assert.equal(isValidSlotKey("2026-12-24", "10:30 AM"), false);
  assert.equal(isValidSlotKey("24_12_2026", "$gt"), false);
  assert.equal(isValidSlotKey("24_12_2026", ""), false);
});

test("bookAppointment prevents double-booking when atomic slot claim fails", async (t) => {
  t.mock.method(doctorModel, "findOneAndUpdate", () => wrapSelect(null));
  t.mock.method(doctorModel, "findById", () => wrapSelect({ available: true }));

  const req = {
    userId: "user-1",
    body: { docId: "doc-1", slotDate: "24_12_2026", slotTime: "10:30 AM" },
  };
  const res = createMockRes();

  await bookAppointment(req, res);
  assert.deepEqual(res.body, { success: false, message: "Slot not available" });
});

test("bookAppointment returns unavailable when doctor is disabled", async (t) => {
  t.mock.method(doctorModel, "findOneAndUpdate", () => wrapSelect(null));
  t.mock.method(doctorModel, "findById", () => wrapSelect({ available: false }));

  const req = {
    userId: "user-1",
    body: { docId: "doc-1", slotDate: "24_12_2026", slotTime: "11:00 AM" },
  };
  const res = createMockRes();

  await bookAppointment(req, res);
  assert.deepEqual(res.body, { success: false, message: "Doctor not available" });
});

test("bookAppointment atomically claims slot, stores visitType/symptoms, and rolls back on save failure", async (t) => {
  const claimedDoc = {
    _id: "doc-1",
    name: "Dr. Test",
    speciality: "Cardiologist",
    fees: 85,
    available: true,
    slots_booked: { "24_12_2026": ["10:30 AM"] },
  };

  let capturedFilter = null;
  let capturedUpdate = null;
  t.mock.method(doctorModel, "findOneAndUpdate", (filter, update) => {
    capturedFilter = filter;
    capturedUpdate = update;
    return wrapSelect(claimedDoc);
  });
  t.mock.method(userModel, "findById", () =>
    wrapSelect({ _id: "user-1", name: "Akshay", image: "https://cdn/user.png" })
  );

  // First verify successful save behavior
  const saveStub = t.mock.method(appointmentModel.prototype, "save", async function saveMock() {
    assert.equal(this.visitType, "Video Consultation");
    assert.equal(this.symptoms, "Chest Pain");
    assert.equal(this.amount, 85);
    return this;
  });

  const okRes = createMockRes();
  await bookAppointment(
    {
      userId: "user-1",
      body: {
        docId: "doc-1",
        slotDate: "24_12_2026",
        slotTime: "10:30 AM",
        visitType: "Video Consultation",
        symptoms: "  Chest Pain  ",
      },
    },
    okRes
  );

  assert.equal(okRes.body.success, true);
  assert.deepEqual(capturedFilter["slots_booked.24_12_2026"], { $ne: "10:30 AM" });
  assert.deepEqual(capturedUpdate.$addToSet, { "slots_booked.24_12_2026": "10:30 AM" });
  assert.equal(saveStub.mock.callCount(), 1);

  // Now simulate save failure and verify slot rollback via $pull
  t.mock.method(appointmentModel.prototype, "save", async () => {
    throw new Error("DB write failed");
  });
  let rollbackArgs = null;
  t.mock.method(doctorModel, "findByIdAndUpdate", async (id, update) => {
    rollbackArgs = { id, update };
    return claimedDoc;
  });

  const failRes = createMockRes();
  await bookAppointment(
    {
      userId: "user-1",
      body: { docId: "doc-1", slotDate: "24_12_2026", slotTime: "10:30 AM" },
    },
    failRes
  );

  assert.equal(failRes.body.success, false);
  assert.equal(rollbackArgs.id, "doc-1");
  assert.deepEqual(rollbackArgs.update.$pull, { "slots_booked.24_12_2026": "10:30 AM" });
});

test("enrichAppointmentsWithLatestMedia synchronizes latest user and doctor media onto snapshots", async (t) => {
  t.mock.method(userModel, "find", () =>
    wrapSelect([{ _id: "u1", name: "Akshay Updated", image: "https://cdn/new-user.png" }])
  );
  t.mock.method(doctorModel, "find", () =>
    wrapSelect([{ _id: "d1", name: "Dr. Updated", image: "https://cdn/new-doc.png", fees: 90 }])
  );

  const enriched = await enrichAppointmentsWithLatestMedia([
    {
      _id: "appt-1",
      userId: "u1",
      docId: "d1",
      userData: { name: "Old User", image: "old-user.png" },
      docData: { name: "Old Doc", image: "old-doc.png" },
      visitType: "In-Clinic",
      symptoms: "Routine Checkup",
      prescription: { notes: "Healthy" },
    },
  ]);

  assert.equal(enriched.length, 1);
  assert.equal(enriched[0].userData.name, "Akshay Updated");
  assert.equal(enriched[0].userData.image, "https://cdn/new-user.png");
  assert.equal(enriched[0].docData.name, "Dr. Updated");
  assert.equal(enriched[0].docData.image, "https://cdn/new-doc.png");
  assert.equal(enriched[0].prescription.notes, "Healthy");
});
