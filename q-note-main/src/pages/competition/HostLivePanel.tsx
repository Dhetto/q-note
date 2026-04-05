import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft, Play, Square, SkipForward, SkipBack, Shuffle,
  Monitor, Users, BookOpen, Trophy, Layers, ListOrdered, Hand,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useLiveCompetition } from "@/hooks/useLiveCompetition";

const statusColors: Record<string, string> = {
  planned: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
  live: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  completed: "bg-muted text-muted-foreground",
};

export default function HostLivePanel() {
  const { id } = useParams<{ id: string }>();
  const live = useLiveCompetition(id!);
  const {
    competition, rounds, currentRound, currentPrompt, currentSurah,
    currentParticipant, promptParticipants, prompts, activePromptIndex,
    activeParticipantIndex, categories, currentCategory, participants,
  } = live;

  const [isRandomizing, setIsRandomizing] = useState<"surah" | "participant" | null>(null);
  const [participantMode, setParticipantMode] = useState<"automatic" | "manual" | "random">("automatic");

  if (!competition) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading...</div>;
  }

  const handleRandomize = async (type: "surah" | "participant") => {
    setIsRandomizing(type);
    setTimeout(async () => {
      if (type === "surah") await live.randomizeSurah();
      else await live.randomizeParticipant();
      setIsRandomizing(null);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link to={`/competition/${id}`}><ArrowLeft className="h-4 w-4" /></Link>
          </Button>
          <div>
            <h1 className="text-xl font-bold">{competition.title}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge className={statusColors[competition.status]} variant="secondary">
                {competition.status.toUpperCase()}
              </Badge>
              <span className="text-xs text-muted-foreground">Host Control Panel</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/competition/${id}/projector`} target="_blank">
              <Monitor className="h-3.5 w-3.5 mr-1" /> Projector
            </Link>
          </Button>
          {competition.status === "planned" && (
            <Button onClick={live.startCompetition}>
              <Play className="h-4 w-4 mr-1" /> Start Competition
            </Button>
          )}
          {competition.status === "live" && (
            <Button variant="destructive" onClick={live.endCompetition}>
              <Square className="h-4 w-4 mr-1" /> End Competition
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Category & Round Control */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Category & Round Control</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Category selector */}
            <div>
              <div className="text-xs font-medium mb-1.5 flex items-center gap-1">
                <Layers className="h-3 w-3" /> Category
              </div>
              <Select
                value={currentCategory?.id || ""}
                onValueChange={(v) => live.selectCategory(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category..." />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({participants.length} participants)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {currentCategory && (
                <div className="text-xs text-muted-foreground mt-1">
                  {live.participants.length} participants · {rounds.length} rounds
                </div>
              )}
            </div>

            <Separator />

            {/* Round selector */}
            <div>
              <div className="text-xs font-medium mb-1.5">Round</div>
              <Select
                value={currentRound?.id || ""}
                onValueChange={(v) => live.setActiveRoundId(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select round..." />
                </SelectTrigger>
                <SelectContent>
                  {rounds.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      Round {r.round_number}: {r.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {currentRound && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Status</span>
                  <Badge className={statusColors[currentRound.status]} variant="secondary">
                    {currentRound.status}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  {currentRound.status === "planned" && (
                    <Button size="sm" className="flex-1" onClick={live.startRound}>
                      <Play className="h-3.5 w-3.5 mr-1" /> Start Round
                    </Button>
                  )}
                  {currentRound.status === "live" && (
                    <Button size="sm" variant="destructive" className="flex-1" onClick={live.endRound}>
                      <Square className="h-3.5 w-3.5 mr-1" /> End Round
                    </Button>
                  )}
                </div>
              </div>
            )}

            <Separator />

            {/* Prompt navigation */}
            <div>
            <div className="space-y-1">
              <div className="text-xs font-medium">
                Prompt {activePromptIndex + 1} of {prompts.length}
              </div>
              {currentRound && (
                <div className="text-xs text-muted-foreground">
                  Cycle {live.participants.length > 0 ? Math.floor(activePromptIndex / live.participants.length) + 1 : 1} / {(currentRound as any).prompts_per_participant || 1}
                </div>
              )}
            </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={live.prevPrompt} disabled={activePromptIndex <= 0}>
                  <SkipBack className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={live.nextPrompt} disabled={activePromptIndex >= prompts.length - 1}>
                  Next Prompt <SkipForward className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>

            <Separator />

            {/* Participant navigation */}
            <div>
              <div className="text-xs font-medium mb-2">
                Participant {promptParticipants.length > 0 ? activeParticipantIndex + 1 : 0} of {promptParticipants.length}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={live.prevParticipant} disabled={activeParticipantIndex <= 0}>
                  <SkipBack className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" className="flex-1" onClick={live.nextParticipant} disabled={activeParticipantIndex >= promptParticipants.length - 1}>
                  Next <SkipForward className="h-3.5 w-3.5 ml-1" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current State Display */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">
              Current Display
              {currentCategory && (
                <span className="text-muted-foreground font-normal ml-2">– {currentCategory.name}</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Participant */}
            <div className="p-4 rounded-lg border bg-muted/30">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">Current Participant</div>
                    <div className="text-lg font-bold">
                      {currentParticipant?.name || "—"}
                    </div>
                    {currentParticipant && (
                      <div className="text-xs text-muted-foreground">
                        Age {currentParticipant.age} · {currentParticipant.sex}
                      </div>
                    )}
                  </div>
                </div>
                <ToggleGroup
                  type="single"
                  value={participantMode}
                  onValueChange={(v) => v && setParticipantMode(v as "automatic" | "manual" | "random")}
                  size="sm"
                >
                  <ToggleGroupItem value="automatic" className="text-xs px-2">
                    <ListOrdered className="h-3 w-3" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="manual" className="text-xs px-2">
                    <Hand className="h-3 w-3" />
                  </ToggleGroupItem>
                  <ToggleGroupItem value="random" className="text-xs px-2">
                    <Shuffle className="h-3 w-3" />
                  </ToggleGroupItem>
                </ToggleGroup>
              </div>
              {participantMode === "random" && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => handleRandomize("participant")}
                  disabled={isRandomizing === "participant"}
                >
                  <Shuffle className={`h-3.5 w-3.5 mr-1 ${isRandomizing === "participant" ? "animate-spin" : ""}`} />
                  {isRandomizing === "participant" ? "Picking..." : "Random"}
                </Button>
              )}
              {participantMode === "manual" && (
                <Select
                  value={currentParticipant?.id || ""}
                  onValueChange={(v) => {
                    // Find participant index and set it
                    const idx = promptParticipants.findIndex((pp: any) => pp.participant?.id === v);
                    if (idx >= 0) live.setActiveParticipantIndex(idx);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select participant..." />
                  </SelectTrigger>
                  <SelectContent>
                    {participants.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {participantMode === "automatic" && (
                <p className="text-xs text-muted-foreground">Sequential order (auto)</p>
              )}
            </div>

            {/* Current Surah */}
            <div className="p-4 rounded-lg border bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BookOpen className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="text-xs text-muted-foreground">Current Surah</div>
                    <div className="text-lg font-bold">
                      {currentSurah ? `${currentSurah.name} (${currentSurah.arabicName})` : "—"}
                    </div>
                    {currentPrompt?.start_verse && (
                      <div className="text-xs text-muted-foreground">
                        Verses {currentPrompt.start_verse}–{currentPrompt.end_verse}
                      </div>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRandomize("surah")}
                  disabled={isRandomizing === "surah"}
                >
                  <Shuffle className={`h-3.5 w-3.5 mr-1 ${isRandomizing === "surah" ? "animate-spin" : ""}`} />
                  {isRandomizing === "surah" ? "Rolling..." : "Random"}
                </Button>
              </div>
            </div>

            {/* Assigned Participants */}
            <div className="p-4 rounded-lg border">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Assigned Participants</span>
                </div>
              </div>
              {promptParticipants.length === 0 ? (
                <p className="text-xs text-muted-foreground">No participants assigned to this prompt.</p>
              ) : (
                <div className="space-y-1">
                  {promptParticipants.map((pp: any, i: number) => (
                    <div
                      key={pp.id}
                      className={`flex items-center justify-between p-2 rounded text-sm ${
                        i === activeParticipantIndex ? "bg-primary/10 border border-primary/20" : ""
                      }`}
                    >
                      <span className="font-medium">{pp.participant?.name || "Unknown"}</span>
                      {i === activeParticipantIndex && (
                        <Badge variant="default" className="text-xs">Active</Badge>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
