import UsersAdmin from "@/components/admin/UsersAdmin";

export default function AdminUsersPage() {
  return (
    <div className="space-y-3">
      <h1 className="text-xl font-black">Users</h1>
      <p className="text-sm text-[var(--muted)]">Ganti role langsung. Admin juga update dokumen admins/.</p>
      <UsersAdmin />
    </div>
  );
}
