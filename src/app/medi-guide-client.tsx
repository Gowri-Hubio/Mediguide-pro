
"use client";

import { useState, useMemo, type FC, useCallback, useEffect } from 'react';
import {
  symptomToMedicineRecommendation,
  type SymptomToMedicineRecommendationOutput,
} from '@/ai/flows/symptom-to-medicine-recommendation';
import { batchTranslateText, type BatchTranslateTextOutput } from '@/ai/flows/batch-translate-text';
import { translations } from '@/lib/translations';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/firebase/auth/use-user';
import { Bot, Send, X, Volume2, VolumeX } from 'lucide-react';

import { AppHeader } from '@/components/header';
import { AppFooter } from '@/components/footer';
import VoiceInputButton from '@/components/voice-input-button';
import { ResultsDisplay } from '@/components/results-display';
import { LearnAtoZ } from '@/components/learn-a-z';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type Language = 'en' | 'ta';

type CustomSymptomToMedicineRecommendationOutput = Omit<SymptomToMedicineRecommendationOutput, 'language'>;

type SearchHistoryEntry = { query: string; result?: string; timestamp?: number };

// localStorage helpers for persistent search history
const SEARCH_HISTORY_KEY = 'medi_search_history_local';
const PENDING_SYNCS_KEY = 'medi_pending_syncs';

function loadLocalSearchHistory(): SearchHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(SEARCH_HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.warn('Failed to load search history from localStorage:', e);
    return [];
  }
}

function saveLocalSearchHistory(history: SearchHistoryEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
  } catch (e) {
    console.warn('Failed to save search history to localStorage:', e);
  }
}

function savePendingSync(entry: SearchHistoryEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const pending = localStorage.getItem(PENDING_SYNCS_KEY);
    const pendingList: SearchHistoryEntry[] = pending ? JSON.parse(pending) : [];
    pendingList.push(entry);
    localStorage.setItem(PENDING_SYNCS_KEY, JSON.stringify(pendingList));
  } catch (e) {
    console.warn('Failed to save pending sync:', e);
  }
}

function getPendingSyncs(): SearchHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const pending = localStorage.getItem(PENDING_SYNCS_KEY);
    return pending ? JSON.parse(pending) : [];
  } catch (e) {
    console.warn('Failed to get pending syncs:', e);
    return [];
  }
}

function clearPendingSyncs(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(PENDING_SYNCS_KEY);
  } catch (e) {
    console.warn('Failed to clear pending syncs:', e);
  }
}


const MediGuideClient: FC = () => {
  const [language, setLanguage] = useState<Language>('en');
  const [symptoms, setSymptoms] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [results, setResults] =
    useState<CustomSymptomToMedicineRecommendationOutput | null>(null);

  const { toast } = useToast();
  const { user } = useUser();
  const t = useMemo(() => translations[language], [language]);
  
    // Dashboard Features State - initialize from localStorage
    const [feedbackText, setFeedbackText] = useState('');
    const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>(() => loadLocalSearchHistory());
    const [showDashboard, setShowDashboard] = useState(false);
    const [dashboardLoading, setDashboardLoading] = useState(false);

  // When user logs in, sync any pending searches to server
  useEffect(() => {
    const syncPendingSearches = async () => {
      if (!user) return;
      const pending = getPendingSyncs();
      if (pending.length === 0) return;

      try {
        const idToken = await user.getIdToken();
        let successCount = 0;
        for (const entry of pending) {
          try {
            const response = await fetch('/api/search-history', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${idToken}`,
              },
              body: JSON.stringify({ query: entry.query, result: entry.result }),
            });
            if (response.ok) {
              successCount++;
            }
          } catch (err) {
            console.warn('Failed to sync pending search:', err);
          }
        }
        if (successCount > 0) {
          clearPendingSyncs();
          console.log(`✓ Synced ${successCount} pending searches to server`);
          toast({ title: `Synced ${successCount} searches`, description: 'Your offline searches are now on the server.', variant: 'default' });
        }
      } catch (err) {
        console.warn('Error syncing pending searches:', err);
      }
    };

    syncPendingSearches();
  }, [user, toast]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text: string, lang: Language) => {
    stopSpeaking();
  
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      toast({ title: "Speech Not Supported", description: "Your browser does not support text-to-speech.", variant: "destructive" });
      return;
    }
  
    const processSpeech = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      const desiredLang = lang === 'ta' ? 'ta-IN' : 'en-US';
      
      const voices = window.speechSynthesis.getVoices();
      const voice = voices.find(v => v.lang === desiredLang);
      
      if (voice) {
        utterance.voice = voice;
      } else {
        console.warn(`Voice for ${desiredLang} not found. Using default.`);
      }
      utterance.lang = desiredLang;
  
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.error("Speech synthesis error:", e);
        toast({ title: "Speech Error", description: "Could not play audio.", variant: "destructive" });
        setIsSpeaking(false);
      };
  
      window.speechSynthesis.speak(utterance);
    };
  
    if (window.speechSynthesis.getVoices().length === 0) {
      window.speechSynthesis.onvoiceschanged = processSpeech;
    } else {
      processSpeech();
    }
  }, [stopSpeaking, toast]);


  const handleSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (!symptoms.trim() || isLoading) return;
  
    setIsLoading(true);
    setResults(null);
    stopSpeaking();
  
    try {
      const response = await symptomToMedicineRecommendation({
        symptoms,
        language,
        includeAlternatives: true,
      });
  
      if (response) {
        const { language: resLanguage, ...resultData } = response;
        setResults(resultData);
        
        // Auto-save search to history
        try {
          await saveSearchToDatabase(symptoms, resultData.disease);
        } catch (saveErr) {
          console.warn('Failed to auto-save search:', saveErr);
          // Don't fail the search if save fails - just log it
        }
      } else {
        toast({ title: t.noResults, variant: 'destructive' });
      }
    } catch (error) {
      console.error(error);
      toast({ title: t.error, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const saveSearchToDatabase = async (query: string, result: string) => {
    const entry: SearchHistoryEntry = { query, result, timestamp: Date.now() };
    
    // Always save locally first
    setSearchHistory(prev => {
      const updated = [entry, ...prev].slice(0, 50);
      saveLocalSearchHistory(updated);
      return updated;
    });
    
    try {
      if (!user) {
        // Not logged in: save to pending syncs so it syncs when user logs back in
        savePendingSync(entry);
        console.log('Search saved locally (will sync when you log in)');
        toast({ title: 'Saved locally', description: 'This search will sync to your account when you sign in.', variant: 'default' });
        return;
      }
      
      const idToken = await user.getIdToken();
      const response = await fetch('/api/search-history', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ query, result }),
      });

      if (response.ok) {
        console.log('✓ Search saved to server');
        toast({ title: 'Saved', description: 'Search saved to your history.', variant: 'default' });
      } else if (response.status === 401) {
        const err = await response.text();
        console.warn('Unauthorized saving search:', err);
        // Save to pending for later sync
        savePendingSync(entry);
        toast({ title: 'Saved locally', description: 'Will sync when you sign in again.', variant: 'destructive' });
      } else {
        const err = await response.text();
        console.warn('Failed to save search:', response.status, err);
        savePendingSync(entry);
        toast({ title: 'Saved locally', description: 'Will sync to server when connection is restored.', variant: 'destructive' });
      }
    } catch (err) {
      console.warn('Could not save to search history:', err);
      savePendingSync(entry);
      toast({ title: 'Network Error', description: 'Search saved locally. Will sync when online.', variant: 'destructive' });
    }
  };

  const handleToggleSpeak = () => {
    if (isSpeaking) {
      stopSpeaking();
    } else if (results) {
        const { disease, recommendedMedicine } = results;
        const textToSpeak = `
          ${t.predictedDisease}: ${disease}.
          ${t.recommendedMedicine}: ${recommendedMedicine.name}.
          ${t.dosage}: ${recommendedMedicine.dosage}.
          ${t.sideEffects}: ${recommendedMedicine.sideEffects}.
          ${t.precautions}: ${recommendedMedicine.precautions}.
        `;
        speak(textToSpeak, language);
    }
  };
  
  const handleLanguageChange = async (newLanguage: Language) => {
    if (isTranslating || language === newLanguage) return;
  
    const oldLanguage = language;
    setLanguage(newLanguage);
    stopSpeaking();
    setIsTranslating(true);
  
    try {
      const textsToTranslate: string[] = [];
      const symptomIndex = symptoms.trim() ? textsToTranslate.push(symptoms) - 1 : -1;
  
      let resultIndices: any = {};
  
      if (results) {
        const { recommendedMedicine, alternatives } = results;
        resultIndices.disease = textsToTranslate.push(results.disease) - 1;
  
        resultIndices.recommended = {
          name: textsToTranslate.push(recommendedMedicine.name) - 1,
          dosage: textsToTranslate.push(recommendedMedicine.dosage) - 1,
          sideEffects: textsToTranslate.push(recommendedMedicine.sideEffects) - 1,
          precautions: textsToTranslate.push(recommendedMedicine.precautions) - 1,
          manufacturer: textsToTranslate.push(recommendedMedicine.manufacturer) - 1,
        };
  
        if (alternatives && alternatives.length > 0) {
          resultIndices.alternatives = alternatives.map(alt => ({
            name: textsToTranslate.push(alt.name) - 1,
            dosage: textsToTranslate.push(alt.dosage) - 1,
            sideEffects: textsToTranslate.push(alt.sideEffects) - 1,
            precautions: textsToTranslate.push(alt.precautions) - 1,
            manufacturer: textsToTranslate.push(alt.manufacturer) - 1,
          }));
        }
      }
  
      if (textsToTranslate.length > 0) {
        const response: BatchTranslateTextOutput = await batchTranslateText({
          texts: textsToTranslate,
          targetLanguage: newLanguage,
        });
        const { translatedTexts } = response;
  
        if (symptomIndex !== -1) {
          setSymptoms(translatedTexts[symptomIndex]);
        }
  
        if (results && translatedTexts.length > 0 && resultIndices.disease !== undefined) {
          const newResults = { ...results };
          
          newResults.disease = translatedTexts[resultIndices.disease];
          
          if(resultIndices.recommended) {
            newResults.recommendedMedicine = {
              name: translatedTexts[resultIndices.recommended.name],
              dosage: translatedTexts[resultIndices.recommended.dosage],
              sideEffects: translatedTexts[resultIndices.recommended.sideEffects],
              precautions: translatedTexts[resultIndices.recommended.precautions],
              manufacturer: translatedTexts[resultIndices.recommended.manufacturer],
            };
          }
  
          if (results.alternatives && resultIndices.alternatives) {
            newResults.alternatives = results.alternatives.map((alt, i) => ({
              ...alt,
              name: translatedTexts[resultIndices.alternatives[i].name],
              dosage: translatedTexts[resultIndices.alternatives[i].dosage],
              sideEffects: translatedTexts[resultIndices.alternatives[i].sideEffects],
              precautions: translatedTexts[resultIndices.alternatives[i].precautions],
              manufacturer: translatedTexts[resultIndices.alternatives[i].manufacturer],
            }));
          }
  
          setResults(newResults);
        }
      }
    } catch (error) {
      console.error("Batch translation error:", error);
      toast({ title: "Translation Error", description: "Could not translate all content.", variant: "destructive" });
      setLanguage(oldLanguage); // Revert language on major error
    } finally {
      setIsTranslating(false);
    }
  };


    // Profile now managed via header profile dialog; removed local profile save here.

    const sendFeedback = async () => {
      if (!feedbackText.trim()) {
        toast({ title: "Feedback cannot be empty", variant: "destructive" });
        return;
      }
      setDashboardLoading(true);
      try {
        if (!user) {
          toast({ title: "Please sign in to send feedback", variant: "destructive" });
          setDashboardLoading(false);
          return;
        }
        const idToken = await user.getIdToken();
        const res = await fetch('/api/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`,
          },
          body: JSON.stringify({ text: feedbackText }),
        });
        if (res.ok) {
          setFeedbackText('');
          toast({ title: "✓ Feedback sent", variant: "default" });
        } else {
          const err = await res.text();
          console.warn('Feedback save failed:', res.status, err);
          toast({ title: "Could not send feedback", description: err, variant: "destructive" });
        }
      } catch (err) {
        console.error('Feedback error:', err);
        toast({ title: "Feedback Error", description: String(err), variant: "destructive" });
      } finally {
        setDashboardLoading(false);
      }
    };

    // Manual save removed: searches are auto-saved after AI results are returned.

    const clearHistory = () => {
      setSearchHistory([]);
      toast({ title: "✓ History cleared", variant: "default" });
    };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <AppHeader language={language} setLanguage={handleLanguageChange} />
      <main className="flex-grow">
        <div className="container mx-auto max-w-4xl px-4 py-8 md:py-12">
          <section className="text-center mb-12">
            <h1 className="font-headline text-4xl md:text-5xl font-bold tracking-tight">
              {t.title}
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              {t.subtitle}
            </p>
          </section>

          <section className="mb-12">
            <div className="mx-auto w-full max-w-2xl">
              <form
                onSubmit={handleSubmit}
                className="relative rounded-lg border bg-card shadow-lg"
              >
                <Textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder={isRecording ? t.listening : t.placeholder}
                  className="w-full resize-none border-0 bg-transparent px-4 py-4 pr-32 text-base focus-visible:ring-0 focus-visible:ring-offset-0"
                  rows={3}
                  disabled={isLoading || isRecording || isTranslating}
                />
                <div className="absolute bottom-3 right-3 flex items-center gap-2">
                  <VoiceInputButton
                    onTranscript={setSymptoms}
                    language={language}
                    isRecording={isRecording}
                    setIsRecording={setIsRecording}
                    disabled={isLoading || isTranslating}
                  />
                  <Button type="submit" size="icon" disabled={isLoading || !symptoms.trim() || isTranslating} aria-label={t.search}>
                    <Send />
                  </Button>
                </div>
              </form>
               {isTranslating && (
                <p className="text-center text-sm text-muted-foreground mt-2">Translating...</p>
              )}
            </div>
          </section>
          
          {results && !isLoading && (
            <div className="my-8 flex justify-center">
              <Button onClick={handleToggleSpeak} variant={isSpeaking ? "destructive" : "outline"}>
                {isSpeaking ? (
                  <>
                    <VolumeX className="mr-2 h-5 w-5" /> Stop Speaking
                  </>
                ) : (
                  <>
                    <Volume2 className="mr-2 h-5 w-5" /> Listen
                  </>
                )}
              </Button>
            </div>
          )}

          <section className="my-12 text-center">
            <p className="mt-4 text-lg text-muted-foreground">
              {t.interactiveHint}
            </p>
          </section>

          {/* Dashboard Features Section with Icons */}
          <section className="my-12">
                    <div className="text-center mb-8">
                      <h2 className="text-3xl font-bold mb-2">📊 Dashboard Features</h2>
                      <p className="text-muted-foreground">Manage your profile and medical information</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                      {/* Profile Editing moved to header profile icon. */}

                      {/* Feedback Submission Card */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button className="h-auto flex flex-col items-center justify-center p-8 bg-green-50 dark:bg-green-950 hover:bg-green-100 dark:hover:bg-green-900 text-green-900 dark:text-green-100 border-2 border-green-200 dark:border-green-800 cursor-pointer transition-all">
                            <div className="text-5xl mb-2">💬</div>
                            <div className="font-bold text-lg">Feedback</div>
                            <div className="text-sm mt-1">Share your thoughts</div>
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>💬 Feedback Submission</DialogTitle>
                            <DialogDescription>Share your thoughts and help us improve</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <textarea 
                              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none dark:bg-gray-800 dark:text-white dark:border-gray-700" 
                              rows={5} 
                              value={feedbackText} 
                              onChange={e => setFeedbackText(e.target.value)}
                              placeholder="Write your feedback here..."
                              disabled={dashboardLoading}
                            />
                            <Button 
                              onClick={sendFeedback}
                              disabled={dashboardLoading}
                              className="w-full bg-green-600 hover:bg-green-700"
                            >
                              {dashboardLoading ? "Sending..." : "📤 Send Feedback"}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>

                      {/* Search History Card */}
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button className="h-auto flex flex-col items-center justify-center p-8 bg-indigo-50 dark:bg-indigo-950 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-900 dark:text-indigo-100 border-2 border-indigo-200 dark:border-indigo-800 cursor-pointer transition-all">
                            <div className="text-5xl mb-2">📋</div>
                            <div className="font-bold text-lg">Search History</div>
                            <div className="text-sm mt-1">{searchHistory.length} searches saved</div>
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-96 overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>📋 Search History</DialogTitle>
                            <DialogDescription>Your past searches and medical queries</DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            {searchHistory.length === 0 ? (
                              <div className="text-center py-8">
                                <p className="text-gray-500 dark:text-gray-400 text-lg">No search history yet</p>
                                <p className="text-gray-400 text-sm">Start by searching for a symptom above</p>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                {searchHistory.map((item, i) => (
                                  <div key={i} className="bg-gray-50 dark:bg-gray-800 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                                    <div className="font-semibold text-gray-900 dark:text-white mb-1">
                                      🔍 {item.query}
                                    </div>
                                    {item.result && (
                                      <div className="text-sm text-gray-600 dark:text-gray-400">
                                        ✅ {item.result}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                            {searchHistory.length > 0 && (
                              <Button 
                                onClick={clearHistory}
                                disabled={dashboardLoading}
                                variant="outline"
                                className="w-full text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                              >
                                🗑️ Clear History
                              </Button>
                            )}
                          </div>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {/* Searches are auto-saved when AI results are produced. */}
                  </section>

          <section className="my-12 text-center">
            <p className="mt-4 text-lg text-muted-foreground">
              {t.interactiveHint}
            </p>
            <div className="mt-4">
              <Dialog>
                <DialogTrigger asChild>
                  <Button>{t.learnAtoZ.title}</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{t.learnAtoZ.title}</DialogTitle>
                  </DialogHeader>
                  <LearnAtoZ language={language} />
                  <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                  </DialogClose>
                </DialogContent>
              </Dialog>
            </div>
          </section>

          <ResultsDisplay
            isLoading={isLoading}
            results={results}
            translations={t}
          />
        </div>
      </main>
      <AppFooter language={language} />
    </div>
  );
};

export default MediGuideClient;
