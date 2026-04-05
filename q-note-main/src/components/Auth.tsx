import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Clock, Mail, User, BookOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { authService } from "@/services/authService";

export const Auth = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [signInMode, setSignInMode] = useState<"email" | "username">("email");
  const { toast } = useToast();
  const { t } = useTranslation();

  const getErrorMessage = (error: unknown) => {
    if (typeof error === "string") return error;
    if (error instanceof Error) return error.message;
    if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
      return error.message;
    }
    return t("auth.invalidCredentials");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await authService.signUp(email, password, `${window.location.origin}/auth/callback`);
    if (error) {
      toast({ title: t("auth.errorTitle"), description: getErrorMessage(error), variant: "destructive" });
    } else {
      setEmailSent(true);
    }
    setLoading(false);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (signInMode === "email") {
        const { error } = await authService.signInWithPassword(email, password);
        if (error) {
          toast({ title: t("auth.errorTitle"), description: getErrorMessage(error), variant: "destructive" });
        }
      } else {
        const trimmedUsername = username.trim();
        const creds = { _username: trimmedUsername, _password: password };

        const { data: studentData, error: studentError } = await authService.verifyStudentCredentials(creds);
        if (studentError) throw new Error(studentError);
        if (studentData) {
          const result = typeof studentData === "string" ? JSON.parse(studentData) : studentData;
          sessionStorage.setItem("student_id", result.id);
          sessionStorage.setItem("student_name", result.name);
          sessionStorage.setItem("student_user_id", result.user_id || "");
          sessionStorage.setItem("student_photo_url", result.photo_url || "");
          sessionStorage.setItem("login_type", "student");
          window.location.href = "/student";
          return;
        }

        const { data: teacherData, error: teacherError } = await authService.verifyTeacherCredentials(creds);
        if (teacherError) throw new Error(teacherError);
        if (teacherData) {
          const result = typeof teacherData === "string" ? JSON.parse(teacherData) : teacherData;
          sessionStorage.setItem("teacher_id", result.id);
          sessionStorage.setItem("teacher_name", result.name);
          sessionStorage.setItem("teacher_user_id", result.user_id || "");
          sessionStorage.setItem("teacher_photo_url", result.photo_url || "");
          sessionStorage.setItem("login_type", "teacher");
          window.location.href = "/teacher";
          return;
        }

        const { data: guardianData, error: guardianError } = await authService.verifyGuardianCredentials(creds);
        if (guardianError) throw new Error(guardianError);
        if (guardianData) {
          const result = typeof guardianData === "string" ? JSON.parse(guardianData) : guardianData;
          sessionStorage.setItem("guardian_id", result.id);
          sessionStorage.setItem("guardian_name", result.name);
          sessionStorage.setItem("guardian_user_id", result.user_id || "");
          sessionStorage.setItem("guardian_photo_url", result.photo_url || "");
          sessionStorage.setItem("login_type", "guardian");
          window.location.href = "/guardian";
          return;
        }

        const { data: judgeData, error: judgeError } = await authService.verifyJudgeCredentialsAny(creds);
        if (judgeError) throw new Error(judgeError);
        if (judgeData) {
          const result = typeof judgeData === "string" ? JSON.parse(judgeData) : judgeData;
          sessionStorage.setItem("judge_id", result.id);
          sessionStorage.setItem("judge_name", result.display_name || username.trim());
          sessionStorage.setItem("judge_competition_id", result.competition_id);
          sessionStorage.setItem("login_type", "judge");
          window.location.href = `/competition/${result.competition_id}/judge`;
          return;
        }

        toast({ title: t("auth.errorTitle"), description: t("auth.invalidCredentials"), variant: "destructive" });
      }
    } catch (error) {
      toast({
        title: t("auth.errorTitle"),
        description: getErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (emailSent) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background islamic-pattern">
        <Card className="w-full max-w-md rounded-2xl border-border/60 shadow-lg">
          <CardHeader className="text-center space-y-3">
            <div className="mx-auto h-14 w-14 rounded-2xl bg-primary flex items-center justify-center shadow-md">
              <Clock className="h-7 w-7 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">{t("auth.checkYourEmail")}</CardTitle>
            <CardDescription>{t("auth.verificationSent", { email })}</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-sm text-muted-foreground">{t("auth.verificationInstructions")}</p>
            <Button variant="ghost" className="text-sm" onClick={() => setEmailSent(false)}>
              {t("auth.backToSignIn")}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background islamic-pattern">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <Card className="w-full max-w-md rounded-2xl border-border/60 shadow-lg">
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-primary flex items-center justify-center shadow-md">
            <BookOpen className="h-7 w-7 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">{t("auth.welcomeBack")}</CardTitle>
          <CardDescription>{t("app.tagline")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="signin">
            <TabsList className="grid w-full grid-cols-2 rounded-xl">
              <TabsTrigger value="signin" className="rounded-lg">{t("auth.signIn")}</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-lg">{t("auth.signUp")}</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <div className="space-y-4">
                <ToggleGroup
                  type="single"
                  value={signInMode}
                  onValueChange={(v) => v && setSignInMode(v as "email" | "username")}
                  className="w-full"
                >
                  <ToggleGroupItem value="email" className="flex-1 gap-1.5 rounded-lg">
                    <Mail className="h-3.5 w-3.5" /> {t("auth.emailMode")}
                  </ToggleGroupItem>
                  <ToggleGroupItem value="username" className="flex-1 gap-1.5 rounded-lg">
                    <User className="h-3.5 w-3.5" /> {t("auth.usernameMode")}
                  </ToggleGroupItem>
                </ToggleGroup>

                <form onSubmit={handleSignIn} className="space-y-4">
                  {signInMode === "email" ? (
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">{t("auth.email")}</Label>
                      <Input
                        id="signin-email"
                        type="email"
                        placeholder="your@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        className="rounded-xl h-11"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="signin-username">{t("auth.username")}</Label>
                      <Input
                        id="signin-username"
                        type="text"
                        placeholder="your_username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                        className="rounded-xl h-11"
                      />
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label htmlFor="signin-password">{t("auth.password")}</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="rounded-xl h-11"
                    />
                  </div>
                  <Button type="submit" className="w-full rounded-xl h-11 font-semibold" disabled={loading}>
                    {loading ? t("auth.signingIn") : t("auth.signIn")}
                  </Button>
                </form>
              </div>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email">{t("auth.email")}</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="rounded-xl h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">{t("auth.password")}</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    className="rounded-xl h-11"
                  />
                </div>
                <Button type="submit" className="w-full rounded-xl h-11 font-semibold" disabled={loading}>
                  {loading ? t("auth.signingUp") : t("auth.signUp")}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
