import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { TheoryEntry, TheoryEntryInput, THEORY_MODULES, useTheory } from "@/hooks/useTheory";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, X } from "lucide-react";
import { storageService } from "@/services/storageService";

interface AddEditTheoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: TheoryEntry | null;
}

export function AddEditTheoryDialog({ open, onOpenChange, entry }: AddEditTheoryDialogProps) {
  const { t } = useTranslation();
  const { createEntry, updateEntry, getCategories } = useTheory();
  const { toast } = useToast();

  const [title, setTitle] = useState("");
  const [module, setModule] = useState("");
  const [category, setCategory] = useState("");
  const [content, setContent] = useState("");
  const [example, setExample] = useState("");
  const [commonMistakes, setCommonMistakes] = useState("");
  const [correctionTips, setCorrectionTips] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);

  // Upload-related state
  const [audioUploadProgress, setAudioUploadProgress] = useState(0);
  const [imageUploadProgress, setImageUploadProgress] = useState(0);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  
  const audioFileRef = useRef<HTMLInputElement>(null);
  const imageFileRef = useRef<HTMLInputElement>(null);

  const existingCategories = module ? getCategories(module) : [];

  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setModule(entry.module);
      setCategory(entry.category || "");
      setContent(entry.content);
      setExample(entry.example || "");
      setCommonMistakes(entry.common_mistakes || "");
      setCorrectionTips(entry.correction_tips || "");
      setAudioUrl(entry.audio_url || "");
      setImageUrl(entry.image_url || "");
      setSortOrder(entry.sort_order);
      setIsPublished(entry.is_published);
    } else {
      setTitle("");
      setModule("");
      setCategory("");
      setContent("");
      setExample("");
      setCommonMistakes("");
      setCorrectionTips("");
      setAudioUrl("");
      setImageUrl("");
      setSortOrder(0);
      setIsPublished(true);
      // Reset upload state
      setAudioUploadProgress(0);
      setImageUploadProgress(0);
      setIsUploadingAudio(false);
      setIsUploadingImage(false);
    }
  }, [entry, open]);

  // Upload functions
  const uploadFile = async (
    file: File,
    type: 'audio' | 'image',
    setProgress: (progress: number) => void,
    setUploading: (uploading: boolean) => void
  ): Promise<string | null> => {
    try {
      setUploading(true);
      setProgress(0);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
      const filePath = `${type}/${fileName}`;

      const { error: uploadError } = await storageService.uploadFile("theory-media", filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = storageService.getPublicUrl("theory-media", filePath);

      toast({
        title: t("common.success"),
        description: t("theory.fileUploaded")
      });

      return publicUrl;
    } catch (error: any) {
      toast({
        title: t("auth.errorTitle"),
        description: error.message,
        variant: "destructive"
      });
      return null;
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = await uploadFile(file, 'audio', setAudioUploadProgress, setIsUploadingAudio);
    if (url) {
      setAudioUrl(url);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = await uploadFile(file, 'image', setImageUploadProgress, setIsUploadingImage);
    if (url) {
      setImageUrl(url);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !module || !content.trim()) return;

    const data: TheoryEntryInput = {
      title: title.trim(),
      module,
      category: category.trim() || null,
      content: content.trim(),
      example: example.trim() || null,
      common_mistakes: commonMistakes.trim() || null,
      correction_tips: correctionTips.trim() || null,
      audio_url: audioUrl.trim() || null,
      image_url: imageUrl.trim() || null,
      metadata: {},
      sort_order: sortOrder,
      is_published: isPublished,
    };

    if (entry) {
      await updateEntry.mutateAsync({ id: entry.id, ...data });
    } else {
      await createEntry.mutateAsync(data);
    }
    onOpenChange(false);
  };

  const isValid = title.trim() && module && content.trim();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {entry ? t("theory.editEntry") : t("theory.addEntry")}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basic" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">{t("theory.tabs.basic")}</TabsTrigger>
            <TabsTrigger value="content">{t("theory.tabs.content")}</TabsTrigger>
            <TabsTrigger value="media">{t("theory.tabs.media")}</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t("theory.fields.title")} *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("theory.placeholders.title")}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("theory.fields.module")} *</Label>
                <Select value={module} onValueChange={setModule}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("theory.placeholders.selectModule")} />
                  </SelectTrigger>
                  <SelectContent>
                    {THEORY_MODULES.map((m) => (
                      <SelectItem key={m.key} value={m.key}>
                        {t(m.labelKey)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t("theory.fields.category")}</Label>
                <Input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder={t("theory.placeholders.category")}
                  list="category-suggestions"
                />
                {existingCategories.length > 0 && (
                  <datalist id="category-suggestions">
                    {existingCategories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sortOrder">{t("theory.fields.sortOrder")}</Label>
                <Input
                  id="sortOrder"
                  type="number"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="flex items-center space-x-2 pt-6">
                <Switch
                  id="published"
                  checked={isPublished}
                  onCheckedChange={setIsPublished}
                />
                <Label htmlFor="published">{t("theory.fields.published")}</Label>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="content" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="content">{t("theory.fields.content")} *</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={t("theory.placeholders.content")}
                rows={8}
                className="font-mono text-sm"
              />
              <p className="text-xs text-muted-foreground">{t("theory.markdownSupported")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="example">{t("theory.fields.example")}</Label>
              <Textarea
                id="example"
                value={example}
                onChange={(e) => setExample(e.target.value)}
                placeholder={t("theory.placeholders.example")}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mistakes">{t("theory.fields.commonMistakes")}</Label>
              <Textarea
                id="mistakes"
                value={commonMistakes}
                onChange={(e) => setCommonMistakes(e.target.value)}
                placeholder={t("theory.placeholders.commonMistakes")}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tips">{t("theory.fields.correctionTips")}</Label>
              <Textarea
                id="tips"
                value={correctionTips}
                onChange={(e) => setCorrectionTips(e.target.value)}
                placeholder={t("theory.placeholders.correctionTips")}
                rows={3}
              />
            </div>
          </TabsContent>

          <TabsContent value="media" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label htmlFor="audioUrl">{t("theory.fields.audioUrl")}</Label>
              <div className="flex gap-2">
                <Input
                  id="audioUrl"
                  value={audioUrl}
                  onChange={(e) => setAudioUrl(e.target.value)}
                  placeholder={t("theory.placeholders.audioUrl")}
                  className="flex-1"
                />
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  ref={audioFileRef}
                  onChange={handleAudioUpload}
                />
                <Button 
                  type="button" 
                  variant="secondary"
                  disabled={isUploadingAudio}
                  onClick={() => audioFileRef.current?.click()}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isUploadingAudio ? t("common.uploading") : t("common.upload")}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{t("theory.audioUrlHint")}</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageUrl">{t("theory.fields.imageUrl")}</Label>
              <div className="flex gap-2">
                <Input
                  id="imageUrl"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={t("theory.placeholders.imageUrl")}
                  className="flex-1"
                />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  ref={imageFileRef}
                  onChange={handleImageUpload}
                />
                <Button 
                  type="button" 
                  variant="secondary"
                  disabled={isUploadingImage}
                  onClick={() => imageFileRef.current?.click()}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isUploadingImage ? t("common.uploading") : t("common.upload")}
                </Button>
              </div>
              {imageUrl && (
                <div className="mt-2 border rounded-lg p-2 relative group">
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => setImageUrl("")}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="max-h-40 mx-auto object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleSave}
            disabled={!isValid || createEntry.isPending || updateEntry.isPending}
          >
            {entry ? t("common.save") : t("common.add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
