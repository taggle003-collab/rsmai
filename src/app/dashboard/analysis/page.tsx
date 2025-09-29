"use client";

import React, { useState, useEffect, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { ResearchHistoryItem } from '@/components/scraper-page';
import { Loader2, Bot, User, Link as LinkIcon, Phone, Mail, Users, ArrowLeft, MessageSquare } from 'lucide-react';
import { performPainPointAnalysis } from '@/app/actions';
import { AnalyzeClientPainPointsOutput } from '@/ai/schemas';
import { ScrollArea } from '@/components/ui/scroll-area';

const SOCIALS_TO_CHECK: Record<string, React.ElementType> = {
    linkedin: Users,
    twitter: Users,
    instagram: Users,
    facebook: Users,
    youtube: Users,
};

export default function AnalysisPage() {
  const [item, setItem] = useState<ResearchHistoryItem | null>(null);
  const [isAnalyzing, startAnalyzingTransition] = useTransition();
  const [analysisResult, setAnalysisResult] = useState<AnalyzeClientPainPointsOutput | null>(null);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedItem = sessionStorage.getItem('activeContact');
      if (storedItem) {
        const parsedItem = JSON.parse(storedItem);
        setItem(parsedItem);
        if(parsedItem.painPoints) {
            setAnalysisResult({ painPoints: parsedItem.painPoints });
        }
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to parse active contact from sessionStorage', error);
      toast({ title: 'Error', description: 'Could not load contact details.', variant: 'destructive' });
      router.push('/');
    }
  }, [router, toast]);

  const handlePainPointAnalysis = () => {
    if (!item) return;

    startAnalyzingTransition(async () => {
        const result = await performPainPointAnalysis(JSON.stringify(item.contact));
        if (result.success && result.data) {
            setAnalysisResult(result.data);
            // Update the item in session storage as well
            const updatedItem = { ...item, painPoints: result.data.painPoints };
            setItem(updatedItem);
            sessionStorage.setItem('activeContact', JSON.stringify(updatedItem));
            
            toast({
                title: 'Pain Point Analysis Complete',
                description: 'Direct pain points have been identified.',
            });
        } else {
            toast({
                title: 'Analysis Failed',
                description: result.error || 'An unknown error occurred.',
                variant: 'destructive',
            });
        }
    });
  };

  const handleCraftOutreach = () => {
    if (item) {
      router.push('/dashboard/craft-messages');
    }
  };
  
  if (!item) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black text-white">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const { contact } = item;

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Button variant="outline" onClick={() => router.push('/')} className="mb-6 bg-transparent border-gray-700 hover:bg-gray-800">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Scraper
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <User className="h-6 w-6" />
                <span>{contact.name || 'Unnamed Contact'}</span>
              </CardTitle>
              <CardDescription>{item.scrapeQuery} from {item.scrapeSource}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <p>{contact.summary}</p>
              <div className="grid gap-2">
                  <div className="flex items-start gap-2">
                      <LinkIcon className="h-4 w-4 mt-1 text-gray-500" />
                      <a href={contact.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline break-all">
                          {contact.sourceUrl}
                      </a>
                  </div>
                  {contact.emails && contact.emails.length > 0 && (
                      <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-gray-500" />
                          <span>{contact.emails.join(', ')}</span>
                      </div>
                  )}
                  {contact.phoneNumbers && contact.phoneNumbers.length > 0 && (
                      <div className="flex items-center gap-2">
                          <Phone className="h-4 w-4 text-gray-500" />
                          <span>{contact.phoneNumbers.join(', ')}</span>
                      </div>
                  )}
                  {contact.socialMediaLinks && contact.socialMediaLinks.length > 0 && (
                      <div className="flex items-start gap-2">
                          <Users className="h-4 w-4 mt-1 text-gray-500" />
                          <div className="flex flex-wrap gap-4">
                              {contact.socialMediaLinks.map(link => {
                                  const Icon = SOCIALS_TO_CHECK[Object.keys(SOCIALS_TO_CHECK).find(s => link.includes(s)) || ''] || LinkIcon;
                                  return (
                                      <a key={link} href={link} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline flex items-center gap-1.5">
                                          <Icon className="h-5 w-5" />
                                          {new URL(link).hostname.replace('www.', '')}
                                      </a>
                                  );
                              })}
                          </div>
                      </div>
                  )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-900 border-gray-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <Bot className="h-6 w-6" />
                <span>AI Pain Point Analysis</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isAnalyzing ? (
                <div className="flex items-center justify-center h-48">
                  <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                </div>
              ) : analysisResult ? (
                <ScrollArea className="h-72">
                  <div className="space-y-4 pr-4">
                    {analysisResult.painPoints.map((p, i) => (
                      <div key={i} className="p-3 bg-gray-800 rounded-lg">
                          <p className="font-bold text-purple-400">[{p.category}]</p>
                          <p className="text-gray-300 mt-1">{p.description}</p>
                          <p className="text-amber-400 mt-2 text-xs"><span className="font-bold">Suggested Service:</span> {p.suggestedService}</p>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <div className="text-center">
                    <p className="text-gray-400 mb-4">Click the button to analyze the contact's potential pain points using AI.</p>
                    <Button onClick={handlePainPointAnalysis} disabled={isAnalyzing} className="w-full bg-purple-600 hover:bg-purple-700">
                      {isAnalyzing ? 'Analyzing...' : 'Run Pain Point Analysis'}
                    </Button>
                </div>
              )}
               {analysisResult && (
                <Button onClick={handleCraftOutreach} className="mt-4 w-full">
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Craft Outreach
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
