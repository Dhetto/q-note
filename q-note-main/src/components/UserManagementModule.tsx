import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Search, Shield, Trash2, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { UserForm } from "@/components/UserForm";
import {
  type AppRole,
  type ManagedUser,
  type StudentConfig,
  type StudentPayload,
  userManagementService,
} from "@/services/userManagementService";

type FormMode = "create" | "edit";

function formatStatusLabel(status: ManagedUser["account_status"]) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function statusVariant(status: ManagedUser["account_status"]) {
  if (status === "active") {
    return "default";
  }

  if (status === "inactive") {
    return "secondary";
  }

  return "destructive";
}

export function UserManagementModule() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [roleDraft, setRoleDraft] = useState<AppRole[] | undefined>(undefined);
  const [studentConfigDraft, setStudentConfigDraft] = useState<StudentConfig | null>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["managed-users"],
    queryFn: async () => {
      const { data, error } = await userManagementService.listUsers();

      if (error) {
        throw new Error(error);
      }

      return data ?? [];
    },
  });

  const createUserMutation = useMutation({
    mutationFn: async (payload: {
      email: string;
      password: string;
      user_name: string;
      display_name: string;
      language: ManagedUser["language"];
      roles: AppRole[];
      student?: StudentPayload;
    }) => {
      const { data, error } = await userManagementService.createUser({
        user: {
          email: payload.email,
          password: payload.password,
          user_name: payload.user_name,
          display_name: payload.display_name,
          language: payload.language,
        },
        roles: payload.roles,
        student: payload.student,
      });

      if (error) {
        throw new Error(error);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["managed-users"] });
      toast({
        title: "User created",
        description: "The account, profile, and roles were created successfully.",
      });
      setFormOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Unable to create user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async (payload: {
      id: string;
      email: string;
      password: string;
      user_name: string;
      display_name: string;
      account_status: ManagedUser["account_status"];
      language: ManagedUser["language"];
      roles: AppRole[];
      student?: StudentPayload;
    }) => {
      const updateResponse = await userManagementService.updateUser(payload.id, {
        user: {
          email: payload.email,
          password: payload.password,
          user_name: payload.user_name,
          display_name: payload.display_name,
          account_status: payload.account_status,
          language: payload.language,
        },
        roles: payload.roles,
        student: payload.student,
      });

      if (updateResponse.error) {
        throw new Error(updateResponse.error);
      }

      return updateResponse.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["managed-users"] });
      toast({
        title: "User updated",
        description: "Profile details and role assignments were saved.",
      });
      setFormOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Unable to update user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (user: ManagedUser) => {
      const { error } = await userManagementService.deleteUser(user.id);

      if (error) {
        throw new Error(error);
      }

      return user;
    },
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ["managed-users"] });
      if (selectedUser?.id === user.id) {
        setFormOpen(false);
        setSelectedUser(null);
        setRoleDraft(undefined);
        setStudentConfigDraft(null);
      }
      toast({
        title: "User deleted",
        description: `${user.display_name || user.email || "The user"} was removed successfully.`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Unable to delete user",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return users;
    }

    return users.filter((user) => {
      const roleText = user.roles.join(" ");

      return (
        user.user_name.toLowerCase().includes(normalizedSearch) ||
        user.display_name.toLowerCase().includes(normalizedSearch) ||
        user.email.toLowerCase().includes(normalizedSearch) ||
        user.account_status.toLowerCase().includes(normalizedSearch) ||
        roleText.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [search, users]);

  const activeUsers = users.filter((user) => user.account_status === "active").length;

  const openCreate = () => {
    setFormMode("create");
    setSelectedUser(null);
    setRoleDraft(undefined);
    setStudentConfigDraft(null);
    setFormOpen(true);
  };

  const openEdit = async (user: ManagedUser) => {
    setFormMode("edit");
    setSelectedUser(user);
    setRoleDraft(user.roles);
    setStudentConfigDraft(user.student_profile ?? null);
    setFormOpen(true);

    const [rolesResult, studentConfigResult] = await Promise.all([
      userManagementService.getUserRoles(user.id),
      userManagementService.getStudentConfig(user.id),
    ]);

    if (rolesResult.error) {
      toast({
        title: "Roles could not be refreshed",
        description: rolesResult.error,
        variant: "destructive",
      });
    } else {
      setRoleDraft(rolesResult.data ?? []);
    }

    if (!studentConfigResult.error && studentConfigResult.data) {
      setStudentConfigDraft(studentConfigResult.data);
    }
  };

  const handleSubmit = async (values: {
    email: string;
    password: string;
    user_name: string;
    display_name: string;
    account_status: ManagedUser["account_status"];
    language: ManagedUser["language"];
    roles: AppRole[];
    student: StudentPayload | null;
  }) => {
    if (formMode === "create") {
      await createUserMutation.mutateAsync(values);
      return;
    }

    if (!selectedUser) {
      return;
    }

    await updateUserMutation.mutateAsync({
      id: selectedUser.id,
      email: values.email,
      password: values.password,
      user_name: values.user_name,
      display_name: values.display_name,
      account_status: values.account_status,
      language: values.language,
      roles: values.roles,
      student: values.student ?? undefined,
    });
  };

  const handleDelete = async (user: ManagedUser) => {
    const confirmed = window.confirm(
      `Delete ${user.display_name || user.email || "this user"}? This will remove their auth account.`,
    );

    if (!confirmed) {
      return;
    }

    await deleteUserMutation.mutateAsync(user);
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px_220px]">
        <Card className="rounded-3xl border-border/70 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-xl font-semibold">Team directory</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-base leading-7 text-muted-foreground">
              Manage authenticated users through the new profile and role model backed by
              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-sm">auth.users</code>,
              <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-sm">user_profiles</code>,
              and
              <code className="ml-1 rounded bg-muted px-1.5 py-0.5 text-sm">user_roles</code>.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border/70 shadow-sm">
          <CardContent className="flex h-full flex-col justify-between p-6">
            <span className="text-sm font-medium text-muted-foreground">Total users</span>
            <div className="flex items-end justify-between gap-3">
              <span className="text-3xl font-semibold">{users.length}</span>
              <Users className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-border/70 shadow-sm">
          <CardContent className="flex h-full flex-col justify-between p-6">
            <span className="text-sm font-medium text-muted-foreground">Active accounts</span>
            <div className="flex items-end justify-between gap-3">
              <span className="text-3xl font-semibold">{activeUsers}</span>
              <Shield className="h-5 w-5 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-3xl border-border/70 shadow-sm">
        <CardHeader className="gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-2xl font-semibold">User list</CardTitle>
            <p className="text-base text-muted-foreground">
              Search by name, email, status, or role. Select a row to edit profile details and roles.
            </p>
          </div>
          <Button onClick={openCreate} className="h-11 rounded-xl px-5 text-base">
            <UserPlus className="mr-2 h-4 w-4" />
            Create user
          </Button>
        </CardHeader>

        <CardContent className="space-y-5 p-6">
          <div className="relative max-w-xl">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users by name, email, status, or role"
              className="h-12 rounded-2xl pl-11 text-base"
            />
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full rounded-2xl" />
              <Skeleton className="h-14 w-full rounded-2xl" />
              <Skeleton className="h-14 w-full rounded-2xl" />
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border/70">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="py-4 text-sm font-semibold">Name</TableHead>
                    <TableHead className="py-4 text-sm font-semibold">User Name</TableHead>
                    <TableHead className="py-4 text-sm font-semibold">Email</TableHead>
                    <TableHead className="py-4 text-sm font-semibold">Status</TableHead>
                    <TableHead className="py-4 text-sm font-semibold">Roles</TableHead>
                    <TableHead className="py-4 text-right text-sm font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-40">
                        <div className="flex flex-col items-center justify-center gap-2 text-center">
                          <Users className="h-8 w-8 text-muted-foreground" />
                          <p className="text-lg font-medium text-foreground">No users found</p>
                          <p className="max-w-md text-sm text-muted-foreground">
                            Try a different search, or create a new user to populate the directory.
                          </p>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredUsers.map((user) => (
                      <TableRow
                        key={user.id}
                        className="cursor-pointer transition-colors hover:bg-muted/30"
                        onClick={() => {
                          void openEdit(user);
                        }}
                      >
                        <TableCell className="py-4">
                          <div className="space-y-1">
                            <p className="text-base font-semibold text-foreground">{user.display_name || "Unnamed user"}</p>
                            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{user.id}</p>
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-base">{user.user_name || "-"}</TableCell>
                        <TableCell className="py-4 text-base">{user.email}</TableCell>
                        <TableCell className="py-4">
                          <Badge variant={statusVariant(user.account_status)} className="rounded-full px-3 py-1 capitalize">
                            {formatStatusLabel(user.account_status)}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="flex flex-wrap gap-2">
                            {user.roles.length > 0 ? (
                              user.roles.map((role) => (
                                <Badge key={role} variant="outline" className="rounded-full px-3 py-1 capitalize">
                                  {role}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-sm text-muted-foreground">No roles assigned</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-4 text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="rounded-xl"
                              onClick={(event) => {
                                event.stopPropagation();
                                void openEdit(user);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="rounded-xl text-destructive hover:text-destructive"
                              disabled={deleteUserMutation.isPending}
                              onClick={(event) => {
                                event.stopPropagation();
                                void handleDelete(user);
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <UserForm
        open={formOpen}
        mode={formMode}
        user={selectedUser}
        initialRoles={roleDraft}
        initialStudentConfig={studentConfigDraft}
        onOpenChange={setFormOpen}
        onSubmit={handleSubmit}
        submitting={createUserMutation.isPending || updateUserMutation.isPending || deleteUserMutation.isPending}
      />
    </div>
  );
}
