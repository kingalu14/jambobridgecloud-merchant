"use client";

import { useEffect, useState, type FormEvent } from "react";
import { apiFetch } from "../api/client";

type TeamPermission = { id: string; name: string; assignable: boolean };
type TeamRole = {
  id: string;
  name: string;
  memberCount: number;
  permissions: Array<{ id: string; name: string }>;
};
type TeamMember = {
  id: string;
  userId: string;
  roleId: string | null;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    setupComplete: boolean;
  };
  role: { id: string; name: string } | null;
};
type TeamData = {
  members: TeamMember[];
  roles: TeamRole[];
  permissions: TeamPermission[];
};
type StaffDraft = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  roleId: string;
};
type RoleDraft = { name: string; permissionIds: string[] };

const blankStaff: StaffDraft = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  roleId: "",
};

function getErrorMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : fallback;
}

function permissionLabel(name: string) {
  return name
    .split(".")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" — ");
}

export default function MerchantTeamPage() {
  const [team, setTeam] = useState<TeamData>({
    members: [],
    roles: [],
    permissions: [],
  });
  const [staff, setStaff] = useState<StaffDraft>(blankStaff);
  const [roleDraft, setRoleDraft] = useState<RoleDraft>({
    name: "",
    permissionIds: [],
  });
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadTeam() {
    const response = await apiFetch.get<TeamData>("/supplier/team", {
      withCredentials: true,
    });
    setTeam(response.data);
    setStaff((current) => ({
      ...current,
      roleId: current.roleId || response.data.roles.find(
        (role) => role.name.toLowerCase() !== "owner",
      )?.id || "",
    }));
  }

  useEffect(() => {
    let active = true;
    apiFetch
      .get<TeamData>("/supplier/team", { withCredentials: true })
      .then((response) => {
        if (active) {
          setTeam(response.data);
          setStaff((current) => ({
            ...current,
            roleId: current.roleId || response.data.roles.find(
              (role) => role.name.toLowerCase() !== "owner",
            )?.id || "",
          }));
        }
      })
      .catch((loadError) => {
        if (active) setError(getErrorMessage(loadError, "Could not load team settings."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function submitStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch.post("/supplier/team/staff", staff, {
        withCredentials: true,
      });
      await loadTeam();
      setStaff((current) => ({ ...blankStaff, roleId: current.roleId }));
      setNotice("Staff member added. They will receive an email to set their password.");
    } catch (submitError) {
      setError(getErrorMessage(submitError, "Could not add staff member."));
      try {
        await loadTeam();
      } catch {
        // Keep the original operation error visible.
      }
    } finally {
      setBusy(false);
    }
  }

  async function saveRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (editingRoleId) {
        await apiFetch.patch(
          `/supplier/team/roles/${editingRoleId}`,
          roleDraft,
          { withCredentials: true },
        );
        setNotice("Role permissions updated.");
      } else {
        await apiFetch.post("/supplier/team/roles", roleDraft, {
          withCredentials: true,
        });
        setNotice("Role created.");
      }
      setRoleDraft({ name: "", permissionIds: [] });
      setEditingRoleId(null);
      await loadTeam();
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Could not save role."));
    } finally {
      setBusy(false);
    }
  }

  function editRole(role: TeamRole) {
    setEditingRoleId(role.id);
    setRoleDraft({
      name: role.name,
      permissionIds: role.permissions.map((permission) => permission.id),
    });
    setError("");
    setNotice("");
  }

  async function deleteRole(role: TeamRole) {
    if (!window.confirm(`Delete the "${role.name}" role?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch.delete(`/supplier/team/roles/${role.id}`, {
        withCredentials: true,
      });
      await loadTeam();
      setNotice("Role deleted.");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Could not delete role."));
    } finally {
      setBusy(false);
    }
  }

  async function changeMemberRole(member: TeamMember, roleId: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch.patch(
        `/supplier/team/staff/${member.id}/role`,
        { roleId },
        { withCredentials: true },
      );
      await loadTeam();
      setNotice(`Access updated for ${member.user.firstName}.`);
    } catch (changeError) {
      setError(getErrorMessage(changeError, "Could not update staff access."));
    } finally {
      setBusy(false);
    }
  }

  async function removeMember(member: TeamMember) {
    if (!window.confirm(`Remove ${member.user.firstName} from your company team?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch.delete(`/supplier/team/staff/${member.id}`, {
        withCredentials: true,
      });
      await loadTeam();
      setNotice("Staff access removed.");
    } catch (removeError) {
      setError(getErrorMessage(removeError, "Could not remove staff member."));
    } finally {
      setBusy(false);
    }
  }

  async function resendInvite(member: TeamMember) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await apiFetch.post(
        `/supplier/team/staff/${member.id}/invite`,
        {},
        { withCredentials: true },
      );
      setNotice(`Password setup email sent to ${member.user.email}.`);
    } catch (inviteError) {
      setError(getErrorMessage(inviteError, "Could not resend setup email."));
    } finally {
      setBusy(false);
    }
  }

  function togglePermission(permissionId: string) {
    setRoleDraft((current) => ({
      ...current,
      permissionIds: current.permissionIds.includes(permissionId)
        ? current.permissionIds.filter((id) => id !== permissionId)
        : [...current.permissionIds, permissionId],
    }));
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-[#25877e]">
            Company access
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-800">
            Team &amp; permissions
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Invite staff and control what they can manage in your merchant account.
          </p>
        </div>
      </header>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading ? (
        <div className="rounded-xl border bg-white p-8 text-sm text-slate-500">Loading team...</div>
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800">Invite staff</h2>
            <p className="mt-1 text-sm text-slate-500">
              We&apos;ll email them a secure link to set their password.
            </p>
            {team.roles.length === 0 ? (
              <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                Create a staff role below before inviting a team member.
              </p>
            ) : (
              <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={(event) => void submitStaff(event)}>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  First name
                  <input required className="rounded-lg border px-3 py-2" value={staff.firstName} onChange={(event) => setStaff({ ...staff, firstName: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Last name
                  <input required className="rounded-lg border px-3 py-2" value={staff.lastName} onChange={(event) => setStaff({ ...staff, lastName: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Email
                  <input required type="email" className="rounded-lg border px-3 py-2" value={staff.email} onChange={(event) => setStaff({ ...staff, email: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Phone
                  <input required type="tel" className="rounded-lg border px-3 py-2" value={staff.phone} onChange={(event) => setStaff({ ...staff, phone: event.target.value })} />
                </label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Access role
                  <select required className="rounded-lg border px-3 py-2" value={staff.roleId} onChange={(event) => setStaff({ ...staff, roleId: event.target.value })}>
                    <option value="">Select a role</option>
                    {team.roles.filter((role) => role.name.toLowerCase() !== "owner").map((role) => (
                      <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                  </select>
                </label>
                <div className="flex items-end">
                  <button disabled={busy || !staff.roleId} className="rounded-lg bg-[#23877e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#176f68] disabled:opacity-50" type="submit">
                    {busy ? "Sending invitation..." : "Invite staff"}
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800">Team members</h2>
            <p className="mt-1 text-sm text-slate-500">
              Staff access is limited to this merchant company.
            </p>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
                  <tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">Account</th><th className="p-3">Actions</th></tr>
                </thead>
                <tbody>
                  {team.members.map((member) => {
                    const isOwner = member.role?.name.toLowerCase() === "owner";
                    return (
                      <tr className="border-b last:border-0" key={member.id}>
                        <td className="p-3 font-medium text-slate-800">{member.user.firstName} {member.user.lastName}</td>
                        <td className="p-3 text-slate-600">{member.user.email}</td>
                        <td className="p-3">
                          {isOwner ? (
                            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">Owner</span>
                          ) : (
                            <select
                              aria-label={`Role for ${member.user.firstName}`}
                              className="rounded-lg border px-2 py-1.5"
                              disabled={busy}
                              value={member.roleId || ""}
                              onChange={(event) => void changeMemberRole(member, event.target.value)}
                            >
                              {team.roles.filter((role) => role.name.toLowerCase() !== "owner").map((role) => (
                                <option key={role.id} value={role.id}>{role.name}</option>
                              ))}
                            </select>
                          )}
                        </td>
                        <td className="p-3">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${member.user.setupComplete ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-800"}`}>
                            {member.user.setupComplete ? "Active" : "Pending setup"}
                          </span>
                        </td>
                        <td className="p-3">
                          {!isOwner && (
                            <div className="flex flex-wrap gap-3">
                              {!member.user.setupComplete && <button type="button" disabled={busy} onClick={() => void resendInvite(member)} className="font-semibold text-[#23877e] hover:underline">Resend setup</button>}
                              <button type="button" disabled={busy} onClick={() => void removeMember(member)} className="font-semibold text-red-700 hover:underline">Remove access</button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {team.members.length === 0 && <tr><td className="p-5 text-center text-slate-500" colSpan={5}>No team members found.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-800">Roles &amp; permissions</h2>
            <p className="mt-1 text-sm text-slate-500">
              Select which merchant areas the role can manage. You can only delegate permissions you have.
            </p>
            <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(260px,0.8fr)_1.2fr]">
              <form className="space-y-4" onSubmit={(event) => void saveRole(event)}>
                <label className="grid gap-1 text-sm font-medium text-slate-700">
                  Role name
                  <input required minLength={2} className="rounded-lg border px-3 py-2" value={roleDraft.name} onChange={(event) => setRoleDraft({ ...roleDraft, name: event.target.value })} />
                </label>
                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-semibold text-slate-700">Permissions</legend>
                  {team.permissions.map((permission) => (
                    <label className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm ${permission.assignable ? "text-slate-700" : "cursor-not-allowed bg-slate-50 text-slate-400"}`} key={permission.id}>
                      <input
                        type="checkbox"
                        disabled={!permission.assignable}
                        checked={roleDraft.permissionIds.includes(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                      />
                      {permissionLabel(permission.name)}
                    </label>
                  ))}
                </fieldset>
                <div className="flex flex-wrap gap-2">
                  <button disabled={busy} className="rounded-lg bg-[#23877e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" type="submit">
                    {busy ? "Saving..." : editingRoleId ? "Save role" : "Create role"}
                  </button>
                  {editingRoleId && <button className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700" type="button" onClick={() => { setEditingRoleId(null); setRoleDraft({ name: "", permissionIds: [] }); }}>Cancel edit</button>}
                </div>
              </form>
              <div className="space-y-3">
                {team.roles.map((role) => {
                  const isOwner = role.name.toLowerCase() === "owner";
                  return (
                    <article className="rounded-lg border p-4" key={role.id}>
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-slate-800">{role.name}{isOwner ? " (protected)" : ""}</h3>
                          <p className="text-xs text-slate-500">{role.memberCount} staff assigned</p>
                        </div>
                        {!isOwner && (
                          <div className="flex gap-3 text-sm font-semibold">
                            <button type="button" onClick={() => editRole(role)} className="text-[#23877e] hover:underline">Edit</button>
                            <button type="button" disabled={busy || role.memberCount > 0} onClick={() => void deleteRole(role)} className="text-red-700 hover:underline disabled:cursor-not-allowed disabled:opacity-40">Delete</button>
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {role.permissions.length ? role.permissions.map((permission) => (
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600" key={permission.id}>{permissionLabel(permission.name)}</span>
                        )) : <span className="text-xs text-slate-400">{isOwner ? "Owner has full company permissions." : "No permissions assigned."}</span>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
