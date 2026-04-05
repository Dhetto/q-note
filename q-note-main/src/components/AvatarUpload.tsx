import { useState, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Camera, X, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { storageService } from "@/services/storageService";
import { useTranslation } from "react-i18next";

interface AvatarUploadProps {
  photoUrl?: string | null;
  name: string;
  onPhotoChange: (url: string | null) => void;
  size?: "sm" | "md" | "lg";
}

export function AvatarUpload({ photoUrl, name, onPhotoChange, size = "md" }: AvatarUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { t } = useTranslation();

  const sizeClasses = {
    sm: "h-12 w-12",
    md: "h-20 w-20",
    lg: "h-24 w-24",
  };

  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({
        title: t("avatar.invalidFileTitle"),
        description: t("avatar.invalidFileDescription"),
        variant: "destructive",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: t("avatar.fileTooLargeTitle"),
        description: t("avatar.fileTooLargeDescription"),
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `avatars/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await storageService.uploadFile(
        "user-avatars",
        filePath,
        file,
        { cacheControl: "3600", upsert: false },
      );

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = storageService.getPublicUrl("user-avatars", filePath);

      onPhotoChange(publicUrl);
      toast({ title: t("avatar.uploadedTitle"), description: t("avatar.uploadedDescription") });
    } catch (err: any) {
      toast({ title: t("avatar.uploadFailedTitle"), description: err.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = () => {
    onPhotoChange(null);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative group">
        <Avatar className={`${sizeClasses[size]} border-2 border-primary/20 shadow-sm`}>
          <AvatarImage src={photoUrl || undefined} alt={name} className="object-cover" />
          <AvatarFallback className="bg-primary/10 text-primary font-bold">
            {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : initials}
          </AvatarFallback>
        </Avatar>
        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
        >
          <Camera className="h-3.5 w-3.5" />
        </Button>
        {photoUrl && (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute -top-1 -right-1 h-5 w-5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={handleRemove}
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUpload}
      />
    </div>
  );
}
