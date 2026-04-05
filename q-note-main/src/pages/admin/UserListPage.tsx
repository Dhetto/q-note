import { UserManagementModule } from "@/components/UserManagementModule";

export default function UserListPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-4xl font-semibold tracking-tight text-foreground">User Management</h1>
        <p className="max-w-3xl text-lg leading-8 text-muted-foreground">
          Create accounts, update profile details, and manage role assignments using the new
          Supabase-backed user model.
        </p>
      </div>

      <UserManagementModule />
    </div>
  );
}
