import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { assets } from "../../assets/assets";
import { AdminContext } from "../../context/AdminContext";
import { AppContext } from "../../context/AppContext";
import { toast } from "react-toastify";
import axios from "axios";

const SPECIALITIES = [
  "General physician",
  "Gynecologist",
  "Dermatologist",
  "Pediatricians",
  "Neurologist",
  "Gastroenterologist",
  "Cardiologist",
  "Orthopedic",
  "Psychiatrist",
  "Ophthalmologist",
  "ENT Specialist",
  "Dentist",
];

const EXPERIENCE_OPTIONS = [
  "1 Year",
  "2 Years",
  "3 Years",
  "4 Years",
  "5 Years",
  "6 Years",
  "7 Years",
  "8 Years",
  "9 Years",
  "10+ Years",
];

const AddDoctor = () => {
  const navigate = useNavigate();
  const { backendUrl, aToken, getAllDoctors } = useContext(AdminContext);
  const { currency } = useContext(AppContext);

  const [docImg, setDocImg] = useState(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [experience, setExperience] = useState("1 Year");
  const [fees, setFees] = useState("");
  const [about, setAbout] = useState("");
  const [speciality, setSpeciality] = useState("General physician");
  const [degree, setDegree] = useState("");
  const [address1, setAddress1] = useState("");
  const [address2, setAddress2] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    setDocImg(null);
    setName("");
    setEmail("");
    setPassword("");
    setExperience("1 Year");
    setFees("");
    setAbout("");
    setSpeciality("General physician");
    setDegree("");
    setAddress1("");
    setAddress2("");
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    if (!docImg) {
      return toast.error("Please select a doctor profile image.");
    }

    if (password.length < 8) {
      return toast.error("Password must be at least 8 characters long.");
    }

    if (Number(fees) <= 0) {
      return toast.error("Please enter a valid consultation fee.");
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("image", docImg);
      formData.append("name", name.trim());
      formData.append("email", email.trim());
      formData.append("password", password);
      formData.append("experience", experience);
      formData.append("fees", Number(fees));
      formData.append("about", about.trim());
      formData.append("speciality", speciality);
      formData.append("degree", degree.trim());
      formData.append("address", JSON.stringify({ line1: address1.trim(), line2: address2.trim() }));

      const { data } = await axios.post(backendUrl + "/api/admin/add-doctor", formData, {
        headers: { aToken },
      });

      if (data.success) {
        toast.success(data.message);
        resetForm();
        getAllDoctors();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
      console.log(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClassName =
    "w-full rounded-xl border border-indigo-100 bg-[#F8FAFF] px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all";

  const previewImageUrl = docImg ? URL.createObjectURL(docImg) : assets.upload_area;

  return (
    <div className="w-full space-y-6">
      {/* -------- Page Header -------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Add New Doctor</h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Onboard a specialist with credentials, consultation fee, and clinic details
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/doctors-list")}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#F2F3FF] border border-indigo-100 text-xs font-semibold text-primary shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          View Doctors List →
        </button>
      </div>

      {/* -------- Main 2-Column Workspace -------- */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <form
          onSubmit={onSubmitHandler}
          className="xl:col-span-8 bg-white border border-indigo-100 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
        >
          {/* Photo Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[#F8FAFF] border border-indigo-100">
            <div className="flex items-center gap-4">
              <label htmlFor="doc-img" className="relative cursor-pointer group shrink-0">
                <img
                  className="w-20 h-20 rounded-2xl object-cover object-top bg-[#F2F3FF] border-2 border-white shadow-xs group-hover:opacity-80 transition-opacity"
                  src={previewImageUrl}
                  alt="Doctor upload"
                />
              </label>
              <input
                onChange={(e) => setDocImg(e.target.files?.[0] || null)}
                type="file"
                id="doc-img"
                accept="image/*"
                hidden
              />
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {docImg ? docImg.name : "Upload Doctor Portrait"}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  PNG or JPG recommended · Displayed on patient &amp; admin portals
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="doc-img"
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#F2F3FF] border border-indigo-200 text-xs font-semibold text-primary cursor-pointer transition-colors"
              >
                {docImg ? "Change Photo" : "Choose Photo"}
              </label>
              {docImg && (
                <button
                  type="button"
                  onClick={() => setDocImg(null)}
                  className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Account & Professional Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Doctor Name</label>
              <input
                onChange={(e) => setName(e.target.value)}
                value={name}
                className={inputClassName}
                type="text"
                placeholder="Dr. Aarav Mehta"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Speciality</label>
              <select
                onChange={(e) => setSpeciality(e.target.value)}
                value={speciality}
                className={`${inputClassName} cursor-pointer`}
              >
                {SPECIALITIES.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Doctor Email</label>
              <input
                onChange={(e) => setEmail(e.target.value)}
                value={email}
                className={inputClassName}
                type="email"
                placeholder="doctor@medicura.com"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-700">Portal Password</label>
                <span className="text-xs text-gray-400">Min. 8 characters</span>
              </div>
              <div className="relative">
                <input
                  onChange={(e) => setPassword(e.target.value)}
                  value={password}
                  className={`${inputClassName} pr-14`}
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  minLength={8}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-primary cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Education / Degree</label>
              <input
                onChange={(e) => setDegree(e.target.value)}
                value={degree}
                className={inputClassName}
                type="text"
                placeholder="MBBS, MD (Cardiology)"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Experience</label>
                <select
                  onChange={(e) => setExperience(e.target.value)}
                  value={experience}
                  className={`${inputClassName} cursor-pointer`}
                >
                  {EXPERIENCE_OPTIONS.map((exp) => (
                    <option key={exp} value={exp}>
                      {exp}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Fees ({currency})
                </label>
                <input
                  onChange={(e) => setFees(e.target.value)}
                  value={fees}
                  className={inputClassName}
                  type="number"
                  min="1"
                  placeholder="50"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Address Line 1</label>
              <input
                onChange={(e) => setAddress1(e.target.value)}
                value={address1}
                className={inputClassName}
                type="text"
                placeholder="17th Cross, Richmond Circle"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Address Line 2</label>
              <input
                onChange={(e) => setAddress2(e.target.value)}
                value={address2}
                className={inputClassName}
                type="text"
                placeholder="Bengaluru / London"
                required
              />
            </div>
          </div>

          {/* About */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-700">About Doctor</label>
              <span className="text-xs text-gray-400">{about.length} chars</span>
            </div>
            <textarea
              onChange={(e) => setAbout(e.target.value)}
              value={about}
              className={inputClassName}
              placeholder="Write a brief overview of the doctor's clinical expertise and background..."
              rows={4}
              required
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-indigo-50">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={resetForm}
              className="px-6 py-2.5 rounded-full border border-indigo-200 bg-white hover:bg-gray-50 text-gray-600 text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              Reset Form
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-8 py-2.5 rounded-full bg-primary hover:bg-[#4e5ef0] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer"
            >
              {isSubmitting ? "Adding Doctor..." : "Add Doctor"}
            </button>
          </div>
        </form>

        {/* Right: Live Patient Card Preview */}
        <aside className="xl:col-span-4 space-y-4">
          <div className="bg-white border border-indigo-100 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                Live Card Preview
              </p>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-xs font-semibold">
                ● Available
              </span>
            </div>

            <div className="rounded-2xl border border-indigo-100 overflow-hidden bg-white shadow-xs">
              <div className="bg-[#F2F3FF] aspect-square overflow-hidden flex items-center justify-center">
                <img
                  className={docImg ? "w-full h-full object-cover object-top" : "w-24 h-24 object-contain opacity-75"}
                  src={previewImageUrl}
                  alt="Preview"
                />
              </div>

              <div className="p-4 space-y-2.5">
                <div>
                  <p className="text-base font-semibold text-gray-900 truncate">
                    {name.trim() || "Dr. Doctor Name"}
                  </p>
                  <p className="text-xs text-primary font-medium mt-0.5">
                    {degree.trim() ? `${degree.trim()} · ${speciality}` : speciality}
                  </p>
                </div>

                <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">
                  {about.trim() || "Doctor biography preview will appear here as you type."}
                </p>

                <div className="flex items-center justify-between pt-2.5 border-t border-indigo-50 text-xs">
                  <span className="text-gray-500">{experience}</span>
                  <span className="font-semibold text-primary">
                    {currency}{fees || "50"} · Book →
                  </span>
                </div>
              </div>
            </div>

            {(address1.trim() || address2.trim()) && (
              <p className="text-xs text-gray-500">
                Clinic: {[address1.trim(), address2.trim()].filter(Boolean).join(", ")}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default AddDoctor;
