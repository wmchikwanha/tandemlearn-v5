import { FingerspellDisplay } from "@/components/FingerspellDisplay";

const FingerspellPage = () => {
  return (
    <main className="min-h-screen bg-background p-4 sm:p-6">
      <div className="max-w-2xl mx-auto space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground">
            Learn to Fingerspell
          </h1>
          <p className="text-sm text-muted-foreground">
            Type any letter or word to see the matching sign-language image.
          </p>
        </header>
        <FingerspellDisplay />
      </div>
    </main>
  );
};

export default FingerspellPage;