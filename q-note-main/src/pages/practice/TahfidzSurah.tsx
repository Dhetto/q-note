import { useParams, Link } from "react-router-dom";
import { SurahDetail } from "@/components/SurahDetail";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function TahfidzSurah() {
  const { surahNumber } = useParams();

  const handleBack = () => {
    // Navigation handled by Link
  };

  return (
    <div>
      <div className="px-2 py-2 border-b">
        <Button asChild variant="ghost" size="sm" className="h-8">
          <Link to="/practice/tahfidz">
            <ArrowLeft className="mr-1 h-4 w-4" />
            Back
          </Link>
        </Button>
      </div>
      
      {surahNumber && (
        <SurahDetail surahNumber={parseInt(surahNumber)} onBack={handleBack} />
      )}
    </div>
  );
}
