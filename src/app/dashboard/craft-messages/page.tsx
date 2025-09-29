"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { ResearchHistoryItem } from '@/components/scraper-page';
import { Loader2, Mail, Bot, ArrowLeft, Copy } from 'lucide-react';
import { performCraftReply } from '@/app/actions';
import { Textarea } from '@/components/ui/textarea';

export default function CraftMessagePage() {
  const [item, setItem] = useState<ResearchHistoryItem | null>(null);
  const [platform, setPlatform] = useState<'email' | 'whatsapp' | null>(null);
  const [isCrafting, setIsCrafting] = useState(false);
  const [craftedMessage, setCraftedMessage] = useState('');

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedItem = sessionStorage.getItem('activeContact');
      if (storedItem) {
        setItem(JSON.parse(storedItem));
      } else {
        toast({ title: 'No Contact Selected', description: 'Please select a contact from the scraper page first.', variant: 'destructive' });
        router.push('/');
      }
    } catch (error) {
      console.error('Failed to parse active contact from sessionStorage', error);
      toast({ title: 'Error', description: 'Could not load contact details.', variant: 'destructive' });
      router.push('/');
    }
  }, [router, toast]);

  const handleCraftReply = async (selectedPlatform: 'email' | 'whatsapp') => {
    if (!item || isCrafting) return;

    setPlatform(selectedPlatform);
    setCraftedMessage('');
    setIsCrafting(true);

    try {
        const result = await performCraftReply({
            contact: item.contact,
            painPoints: item.painPoints,
            platform: selectedPlatform
        });

        if (result.success && result.data) {
            const { subject, body, callToAction } = result.data;
            let fullMessage = '';
            if (selectedPlatform === 'email' && subject) {
                fullMessage += `Subject: ${subject}\n\n`;
            }
            fullMessage += `${body}\n\n${callToAction}`;

            setCraftedMessage(fullMessage);
            toast({
                title: 'Message Crafted',
                description: `A personalized ${selectedPlatform} message has been generated.`,
            });
        } else {
            toast({
                title: 'Crafting Failed',
                description: result.error || 'An unknown error occurred.',
                variant: 'destructive',
            });
        }
    } catch (error) {
        toast({
            title: 'Crafting Failed',
            description: 'An unexpected error occurred.',
            variant: 'destructive',
        });
    } finally {
        setIsCrafting(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(craftedMessage).then(() => {
        toast({ title: "Copied!", description: "Message copied to clipboard." });
    }, () => {
        toast({ title: "Failed to copy", variant: "destructive" });
    });
  };

  if (!item) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-black text-white">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <Button variant="outline" onClick={() => router.push('/dashboard/analysis')} className="mb-6 bg-transparent border-gray-700 hover:bg-gray-800">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Analysis
        </Button>

        <Card className="bg-gray-900 border-gray-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Bot className="h-6 w-6" />
              <span>Craft Your Message</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
                <h3 className="text-base font-semibold mb-2">Choose Platform</h3>
                <p className="text-sm text-muted-foreground mb-4">Select the platform to generate a personalized message for {item.contact.name}.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Button
                        variant={platform === 'email' ? 'default' : 'outline'}
                        onClick={() => handleCraftReply('email')}
                        disabled={isCrafting}
                        className="bg-purple-600 hover:bg-purple-700 data-[state=inactive]:bg-gray-800  data-[state=inactive]:border-gray-700"
                    >
                        {isCrafting && platform === 'email' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                        Generate Email
                    </Button>
                    <Button
                        variant={platform === 'whatsapp' ? 'default' : 'outline'}
                        onClick={() => handleCraftReply('whatsapp')}
                        disabled={isCrafting}
                        className="bg-green-600 hover:bg-green-700 data-[state=inactive]:bg-gray-800 data-[state=inactive]:border-gray-700"
                    >
                        {isCrafting && platform === 'whatsapp' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
                        Generate WhatsApp
                    </Button>
                </div>
            </div>

            {isCrafting && (
                <div className="flex items-center justify-center h-64 bg-gray-800 rounded-md">
                    <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
                </div>
            )}
            
            {craftedMessage && !isCrafting && (
                <div>
                    <h3 className="text-base font-semibold mb-2">Generated Message</h3>
                    <Textarea
                        value={craftedMessage}
                        readOnly
                        className="h-64 bg-gray-800 border-gray-700 text-white"
                    />
                    <Button onClick={copyToClipboard} className="mt-2 w-full">
                      <Copy className="mr-2 h-4 w-4" />
                      Copy Message
                    </Button>
                </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
