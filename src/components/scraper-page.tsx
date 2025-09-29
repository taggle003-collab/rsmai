"use client";

import React, { useState, useTransition, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Globe, MessageSquare, Newspaper, Instagram, Facebook, Linkedin, Youtube, Twitter, MessageCircle } from "lucide-react";
import { performScrape } from "@/app/actions";
import type { ScrapeWebsiteInput, ScrapedResult } from "@/ai/schemas";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useRouter } from "next/navigation";

type ScrapeSource = ScrapeWebsiteInput["source"];

const sourceConfig: Record<ScrapeSource, { label: string; icon: React.ElementType }> = {
    website: { label: "Web", icon: Globe },
    reddit: { label: "Reddit", icon: MessageSquare },
    news: { label: "News Articles Query", icon: Newspaper },
    instagram: { label: "Instagram", icon: Instagram },
    facebook: { label: "Facebook", icon: Facebook },
    linkedin: { label: "LinkedIn Search", icon: Linkedin },
    youtube: { label: "YouTube", icon: Youtube },
};

export type ResearchHistoryItem = {
    id: string;
    date: string;
    scrapeQuery: string;
    scrapeSource: ScrapeSource;
    scrapeLocation?: string;
    contact: ScrapedResult;
};

type ScrapedItem = ScrapedResult & { id: string };

export default function ScraperPage() {
  const [scrapeQuery, setScrapeQuery] = useState("graphic designers");
  const [scrapeLocation, setScrapeLocation] = useState("India");
  const [scrapeSource, setScrapeSource] = useState<ScrapeSource>("website");
  const [scrapedResults, setScrapedResults] = useState<ScrapedItem[]>([]);
  const [history, setHistory] = useState<ResearchHistoryItem[]>([]);
  
  const [isScraping, startScrapingTransition] = useTransition();

  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    try {
      const storedHistory = sessionStorage.getItem("researchHistory");
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (error) {
      console.error("Failed to parse history from sessionStorage", error);
      sessionStorage.removeItem("researchHistory");
    }
  }, []);

  useEffect(() => {
    try {
        sessionStorage.setItem("researchHistory", JSON.stringify(history));
    } catch (error) {
        console.error("Failed to save history to sessionStorage", error);
    }
  }, [history]);

  const handleScrape = () => {
    if (!scrapeQuery.trim()) {
      toast({ title: "Input required", description: `Please enter a target to search for.`, variant: "destructive" });
      return;
    }

    setScrapedResults([]);
    const scrapeInput: ScrapeWebsiteInput = { 
      source: scrapeSource, 
      query: scrapeQuery,
      ...(scrapeLocation.trim() && { location: scrapeLocation.trim() })
    };

    startScrapingTransition(async () => {
      const scrapeResult = await performScrape(scrapeInput);
      if (scrapeResult.success && scrapeResult.data) {
        const newResults = scrapeResult.data.results.map((r) => ({ ...r, id: `${r.sourceUrl}-${Math.random()}` }));
        setScrapedResults(newResults);
        toast({
          title: "Scraping Complete",
          description: `${newResults.length} contacts found. Select which ones to add to your research.`,
        });
      } else {
        toast({
          title: "Scraping Failed",
          description: scrapeResult.error || "An unknown error occurred.",
          variant: "destructive",
        });
      }
    });
  };

  const handleAddToHistory = (resultToAdd: ScrapedItem) => {
    if (history.some(item => item.contact.sourceUrl === resultToAdd.sourceUrl)) {
        toast({
            title: "Duplicate",
            description: "This contact is already in your research history.",
            variant: "destructive"
        });
        return;
    }
  
    const newHistoryItem: ResearchHistoryItem = {
      id: resultToAdd.id,
      date: new Date().toLocaleDateString(),
      scrapeQuery: scrapeQuery || "N/A",
      scrapeSource: scrapeSource,
      ...(scrapeLocation.trim() && { scrapeLocation: scrapeLocation.trim() }),
      contact: resultToAdd,
    };
  
    setHistory(prev => [newHistoryItem, ...prev]);
    setScrapedResults(prev => prev.filter(r => r.id !== resultToAdd.id));
    
    sessionStorage.setItem('activeContact', JSON.stringify(newHistoryItem));
    router.push('/dashboard/analysis');
  };

  const isPending = isScraping;

  return (
      <div className="flex flex-col h-full w-full bg-black text-white">
        <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-8">
          <div>
            <h1 className="text-2xl font-bold">1. Configure Your Scrape</h1>
            <p className="text-muted-foreground">Select data sources and specify a target to begin.</p>
          </div>
          <div className="grid gap-6">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Data Sources</label>
              <div className="flex flex-wrap gap-2">
                {Object.entries(sourceConfig).map(([source, config]) => (
                  <Button
                    key={source}
                    variant={scrapeSource === source ? "default" : "outline"}
                    onClick={() => setScrapeSource(source as ScrapeSource)}
                    className="bg-gray-800 border-gray-700 hover:bg-gray-700 data-[state=on]:bg-purple-600 data-[state=on]:text-white"
                  >
                    <config.icon className="mr-2 h-4 w-4" />
                    {config.label}
                  </Button>
                ))}
                 <Button
                    variant={"outline"}
                    className="bg-gray-800 border-gray-700 hover:bg-gray-700"
                  >
                    <Twitter className="mr-2 h-4 w-4" />
                    X
                  </Button>
                  <Button
                    variant={"outline"}
                    className="bg-gray-800 border-gray-700 hover:bg-gray-700"
                  >
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Discord
                  </Button>
              </div>
            </div>

            <div className="grid gap-2">
              <label htmlFor="target-input" className="text-sm font-medium">Target</label>
              <Input
                id="target-input"
                placeholder="graphic designers"
                value={scrapeQuery}
                onChange={(e) => setScrapeQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
                disabled={isPending}
                className="bg-gray-800 border-gray-700"
              />
            </div>

            <div className="grid gap-2">
              <label htmlFor="location-input" className="text-sm font-medium">Location (Optional)</label>
              <Input
                id="location-input"
                placeholder="India"
                value={scrapeLocation}
                onChange={(e) => setScrapeLocation(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
                disabled={isPending}
                className="bg-gray-800 border-gray-700"
              />
            </div>

            <Button onClick={handleScrape} disabled={isScraping} className="w-full bg-purple-600 hover:bg-purple-700">
              {isScraping ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scraping...
                </>
              ) : (
                "Scrape Contacts"
              )}
            </Button>
            
            {scrapedResults.length > 0 && (
              <Card className="bg-gray-900 border-gray-800">
                <CardHeader>
                  <CardTitle>Scraped Contacts ({scrapedResults.length} found)</CardTitle>
                  <CardDescription>Select a contact to begin your analysis.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {scrapedResults.map((result) => (
                            <div key={result.id} className="flex justify-between items-center p-3 rounded-lg bg-gray-800">
                                <div className="flex items-center gap-3">
                                    <User className="h-5 w-5 text-gray-400" />
                                    <span className="font-semibold text-white">{result.name || "Unnamed Contact"}</span>
                                </div>
                                <Button 
                                    size="sm" 
                                    onClick={() => handleAddToHistory(result)} 
                                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold">
                                    Analyze
                                </Button>
                            </div>
                        ))}
                    </div>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
  );
}
