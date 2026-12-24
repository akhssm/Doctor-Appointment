import userModel from "../models/userModel.js";
import doctorModel from "../models/doctorModel.js";

/**
 * Enrich embedded userData and docData snapshots on appointment records
 * with the latest profile names and images from MongoDB.
 */
export const enrichAppointmentsWithLatestMedia = async (appointments) => {
  if (!appointments || appointments.length === 0) return [];

  const userIds = [...new Set(appointments.map((a) => String(a.userId)).filter(Boolean))];
  const docIds = [...new Set(appointments.map((a) => String(a.docId)).filter(Boolean))];

  const [users, doctors] = await Promise.all([
    userIds.length ? userModel.find({ _id: { $in: userIds } }).select("_id name image") : [],
    docIds.length ? doctorModel.find({ _id: { $in: docIds } }).select("_id name image") : [],
  ]);

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const doctorById = new Map(doctors.map((d) => [String(d._id), d]));

  return appointments.map((appt) => {
    const plain = typeof appt.toObject === "function" ? appt.toObject() : { ...appt };
    const latestUser = userById.get(String(plain.userId));
    const latestDoctor = doctorById.get(String(plain.docId));

    if (latestUser && plain.userData) {
      plain.userData = { ...plain.userData, image: latestUser.image, name: latestUser.name };
    }
    if (latestDoctor && plain.docData) {
      plain.docData = { ...plain.docData, image: latestDoctor.image, name: latestDoctor.name };
    }
    return plain;
  });
};
