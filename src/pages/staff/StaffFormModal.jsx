import { useEffect, useState } from "react";
import Modal from "../../components/ui/Modal.jsx";
import Field, { Select, TextInput } from "../../components/ui/Field.jsx";
import EntityPicker from "../../components/ui/EntityPicker.jsx";
import { createStaff, updateStaff } from "../../lib/api/staff.js";
import { listDepartments } from "../../lib/api/departments.js";
import { listAllDesignations } from "../../lib/api/designations.js";
import { searchUsersEligibleForStaff } from "../../lib/api/users.js";
import { listRoles } from "../../lib/api/roles.js";

const EMPTY_FORM = {
  userMode: "new", // "new" (create the login account inline) or "existing" (pick one from /user/eligible-for-staff)
  userId: null,
  userLabel: "",
  newUserEmail: "",
  newUserPassword: "",
  departmentId: "",
  designationId: "",
  firstName: "",
  lastName: "",
  gender: "",
  contactNo: "",
  licenseNumber: "",
  joinDate: "",
  // Assigned at creation only (see StaffCreateRequestDTO.roleIds) - this is
  // how someone becomes a hospital admin: pick the seeded "Admin" role here.
  // userType never granted permissions, roles do (DashboardRouter routes
  // off staff roles), so there's no separate "make this person an admin" toggle.
  roleIds: [],
};

const PASSWORD_HINT = "8+ characters, with an uppercase letter, lowercase letter, number, and symbol (@#$%^&+=).";

function toFormState(staff) {
  if (!staff) return EMPTY_FORM;
  return {
    ...EMPTY_FORM,
    userId: staff.userId,
    userLabel: staff.userEmail,
    departmentId: staff.departmentId ?? "",
    designationId: staff.designationId ?? "",
    firstName: staff.firstName ?? "",
    lastName: staff.lastName ?? "",
    gender: staff.gender ?? "",
    contactNo: staff.contactNo ?? "",
    licenseNumber: staff.licenseNumber ?? "",
    joinDate: staff.joinDate ?? "",
  };
}

export default function StaffFormModal({ open, onClose, staff, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [roles, setRoles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const isEdit = !!staff;

  useEffect(() => {
    if (open) {
      setForm(toFormState(staff));
      setErrors({});
      setSubmitError(null);
      listDepartments().then(setDepartments).catch(() => setDepartments([]));
      listAllDesignations().then(setDesignations).catch(() => setDesignations([]));
      if (!staff) listRoles({ size: 200 }).then((page) => setRoles(page.content ?? [])).catch(() => setRoles([]));
    }
  }, [open, staff]);

  function set(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function toggleRole(roleId) {
    setForm((f) => ({
      ...f,
      roleIds: f.roleIds.includes(roleId) ? f.roleIds.filter((id) => id !== roleId) : [...f.roleIds, roleId],
    }));
  }

  async function searchUnlinkedUsers(query) {
    const page = await searchUsersEligibleForStaff({ firstName: query, isActive: true, size: 8 });
    return page.content ?? [];
  }

  function validate() {
    const next = {};
    if (!isEdit) {
      if (form.userMode === "existing") {
        if (!form.userId) next.userId = "Pick the user account for this staff member.";
      } else {
        if (!form.newUserEmail.trim()) next.newUserEmail = "Email is required.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.newUserEmail)) next.newUserEmail = "Enter a valid email.";
        if (!form.newUserPassword) next.newUserPassword = "Password is required.";
        else if (!/^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=])\S{8,}$/.test(form.newUserPassword))
          next.newUserPassword = PASSWORD_HINT;
      }
    }
    if (!form.departmentId) next.departmentId = "Department is required.";
    if (!form.designationId) next.designationId = "Designation is required.";
    if (!form.firstName.trim()) next.firstName = "First name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.firstName)) next.firstName = "Letters and spaces only.";
    if (!form.lastName.trim()) next.lastName = "Last name is required.";
    else if (!/^[A-Za-z ]+$/.test(form.lastName)) next.lastName = "Letters and spaces only.";
    if (!form.gender) next.gender = "Gender is required.";
    if (form.contactNo && !/^[0-9+\- ]{7,15}$/.test(form.contactNo)) next.contactNo = "Enter a valid phone number.";
    if (!form.joinDate) next.joinDate = "Join date is required.";
    else if (new Date(form.joinDate) > new Date()) next.joinDate = "Join date can't be in the future.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const shared = {
      departmentId: Number(form.departmentId),
      designationId: Number(form.designationId),
      firstName: form.firstName,
      lastName: form.lastName,
      gender: form.gender,
      contactNo: form.contactNo || undefined,
      licenseNumber: form.licenseNumber || undefined,
      joinDate: form.joinDate,
    };

    const userFields =
      form.userMode === "existing"
        ? { userId: form.userId }
        : { newUserEmail: form.newUserEmail, newUserPassword: form.newUserPassword };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await updateStaff(staff.id, shared)
        : await createStaff({ ...shared, ...userFields, roleIds: form.roleIds });
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setSubmitError(err.response?.data?.message || "Couldn't save this staff member. Check the form and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit staff member" : "Add staff member"}
      description={isEdit ? `Updating ${staff.firstName} ${staff.lastName}` : "Create a login and staff profile together, or attach an existing account."}
      width="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isEdit ? (
          <div className="space-y-3 rounded-lg border border-ink-950/10 p-3">
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-1.5">
                <input type="radio" checked={form.userMode === "new"} onChange={() => set("userMode", "new")} />
                Create a new login
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" checked={form.userMode === "existing"} onChange={() => set("userMode", "existing")} />
                Use an existing account
              </label>
            </div>

            {form.userMode === "existing" ? (
              <Field label="User account" required error={errors.userId}>
                <EntityPicker
                  selectedLabel={form.userLabel}
                  onClear={() => {
                    set("userId", null);
                    set("userLabel", "");
                  }}
                  onSearch={searchUnlinkedUsers}
                  onSelect={(u) => {
                    set("userId", u.id);
                    set("userLabel", `${u.firstName} ${u.lastName} · ${u.email}`);
                    if (!form.firstName) set("firstName", u.firstName);
                    if (!form.lastName) set("lastName", u.lastName);
                  }}
                  renderOption={(u) => `${u.firstName} ${u.lastName} · ${u.email}`}
                  placeholder="Search users by first name…"
                />
              </Field>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Email" required error={errors.newUserEmail}>
                  <TextInput type="email" value={form.newUserEmail} onChange={(e) => set("newUserEmail", e.target.value)} />
                </Field>
                <Field label="Password" required error={errors.newUserPassword || undefined}>
                  <TextInput type="password" value={form.newUserPassword} onChange={(e) => set("newUserPassword", e.target.value)} />
                  {!errors.newUserPassword ? <span className="mt-1 block text-xs text-ink-800/40">{PASSWORD_HINT}</span> : null}
                </Field>
              </div>
            )}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="First name" required error={errors.firstName}>
            <TextInput value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
          </Field>
          <Field label="Last name" required error={errors.lastName}>
            <TextInput value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
          </Field>
          <Field label="Department" required error={errors.departmentId}>
            <Select value={form.departmentId} onChange={(e) => set("departmentId", e.target.value)}>
              <option value="">Select…</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.departmentName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Designation" required error={errors.designationId}>
            <Select value={form.designationId} onChange={(e) => set("designationId", e.target.value)}>
              <option value="">Select…</option>
              {designations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <Select value={form.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">Select…</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </Select>
          </Field>
          <Field label="Contact number" error={errors.contactNo}>
            <TextInput value={form.contactNo} onChange={(e) => set("contactNo", e.target.value)} placeholder="+94 71 234 5678" />
          </Field>
          <Field label="License number">
            <TextInput value={form.licenseNumber} onChange={(e) => set("licenseNumber", e.target.value)} />
          </Field>
          <Field label="Join date" required error={errors.joinDate}>
            <TextInput type="date" value={form.joinDate} onChange={(e) => set("joinDate", e.target.value)} />
          </Field>
        </div>

        {!isEdit ? (
          <Field label="Roles" error={errors.roleIds}>
            <p className="mb-2 text-xs text-ink-800/50">
              Optional. Assign the "Admin" role to make this person a hospital admin — permissions come from roles, not from account type.
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg border border-ink-950/10 p-3 sm:grid-cols-3">
              {roles.map((r) => (
                <label key={r.id} className="flex items-center gap-1.5 text-sm">
                  <input type="checkbox" checked={form.roleIds.includes(r.id)} onChange={() => toggleRole(r.id)} />
                  {r.name}
                </label>
              ))}
            </div>
          </Field>
        ) : null}

        {submitError ? <p className="text-sm text-accent-rose">{submitError}</p> : null}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-ink-800/70 hover:bg-surface-muted">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600 disabled:opacity-60">
            {submitting ? "Saving…" : isEdit ? "Save changes" : "Register staff member"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
