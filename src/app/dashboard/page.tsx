"use client";

import React, { useEffect, useState } from "react";
import { useUser, useAuth } from "@/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

async function fetchProfile(uid: string, idToken: string) {
  try {
    const res = await fetch(`/api/users`, { 
      headers: { 
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      } 
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("Error fetching profile:", res.status, err);
      return null;
    }
    return res.json();
  } catch (e) {
    console.error("Error fetching profile:", e);
    return null;
  }
}

async function saveProfileApi(payload: any, token: string) {
  try {
    const body = { 
      id: payload.id,
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      theme: payload.theme
    };
    const res = await fetch(`/api/users`, { 
      method: "POST", 
      body: JSON.stringify(body), 
      headers: { 
        "content-type": "application/json", 
        Authorization: `Bearer ${token}`
      } 
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("API error:", res.status, err);
      throw new Error(`API error: ${res.status}`);
    }
    return res.json();
  } catch (e) {
    console.error("Error saving profile:", e);
    throw e;
  }
}

async function sendFeedbackApi(payload: any, token: string) {
  try {
    const body = { 
      userId: payload.userId,
      text: payload.text
    };
    const res = await fetch(`/api/feedback`, { 
      method: "POST", 
      body: JSON.stringify(body), 
      headers: { 
        "content-type": "application/json", 
        Authorization: `Bearer ${token}`
      } 
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("API error:", res.status, err);
      throw new Error(`API error: ${res.status}`);
    }
    return res.json();
  } catch (e) {
    console.error("Error sending feedback:", e);
    throw e;
  }
}

async function fetchSearchHistory(uid: string, idToken: string) {
  try {
    const res = await fetch(`/api/search-history`, { 
      headers: { 
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      } 
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("Error fetching search history:", res.status, err);
      return [];
    }
    return res.json();
  } catch (e) {
    console.error("Error fetching search history:", e);
    return [];
  }
}

async function saveSearchApi(payload: any, token: string) {
  try {
    const body = { 
      userId: payload.userId,
      query: payload.query,
      result: payload.result || null
    };
    const res = await fetch(`/api/search-history`, { 
      method: 'POST', 
      body: JSON.stringify(body), 
      headers: { 
        'content-type': 'application/json', 
        Authorization: `Bearer ${token}`
      } 
    });
    if (!res.ok) {
      const err = await res.text();
      console.error("API error:", res.status, err);
      throw new Error(`API error: ${res.status}`);
    }
    return res.json();
  } catch (e) {
    console.error("Error saving search:", e);
    throw e;
  }
}

export default function DashboardPage() {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const auth = useAuth();
  const router = useRouter();
  const [feedbackText, setFeedbackText] = useState("");
  const [searchHistory, setSearchHistory] = useState<Array<{ query: string; result?: string }>>([]);
  const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
  const [loading, setLoading] = useState(false);
  const [symptomQuery, setSymptomQuery] = useState('');
  const [aiResult, setAiResult] = useState('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const idToken = await user.getIdToken();
        const profile = await fetchProfile(user.uid, idToken);
        if (profile) {
          setFirstName(profile.firstName || "");
          setLastName(profile.lastName || "");
          setTheme(profile.theme || "system");
        }
        const history = await fetchSearchHistory(user.uid, idToken);
        setSearchHistory(history || []);
      } catch (e) {
        console.error("Error loading dashboard:", e);
        toast({ title: "Error loading data", description: String(e), variant: "destructive" });
      }
    })();
  }, [user, toast]);

  const saveProfile = async () => {
    if (!user) return toast({ title: "Not signed in" });
    try {
      setLoading(true);
      const token = await user.getIdToken();
      await saveProfileApi({ id: user.uid, email: user.email, firstName, lastName, theme }, token);
      toast({ title: "✓ Profile saved successfully", variant: "default" });
    } catch (e) {
      toast({ title: "Error saving profile", description: String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const sendFeedback = async () => {
    if (!user) return toast({ title: "Not signed in" });
    if (!feedbackText.trim()) return toast({ title: "Feedback cannot be empty", variant: "destructive" });
    try {
      setLoading(true);
      const token = await user.getIdToken();
      await sendFeedbackApi({ userId: user.uid, text: feedbackText }, token);
      setFeedbackText("");
      toast({ title: "✓ Feedback sent", variant: "default" });
    } catch (e) {
      toast({ title: "Error sending feedback", description: String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const saveSearch = async () => {
    if (!user) return toast({ title: "Not signed in" });
    if (!symptomQuery.trim()) return toast({ title: "Please describe your symptoms", variant: "destructive" });
    try {
      setLoading(true);
      const token = await user.getIdToken();
      await saveSearchApi({ userId: user.uid, query: symptomQuery, result: aiResult || null }, token);
      setSearchHistory(prev => [{ query: symptomQuery, result: aiResult }, ...prev].slice(0, 50));
      setSymptomQuery('');
      setAiResult('');
      toast({ title: "✓ Search saved", variant: "default" });
    } catch (e) {
      toast({ title: "Error saving search", description: String(e), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setSearchHistory([]);
    toast({ title: "✓ History cleared locally", description: "Server records remain", variant: "default" });
  };

  const applyTheme = async (t: "system" | "light" | "dark") => {
    setTheme(t);
    if (t === "system") {
      document.documentElement.classList.remove("dark");
    } else if (t === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    // persist to profile if signed in
    if (user) {
      try {
        const token = await user.getIdToken();
          await saveProfileApi({ id: user.uid, email: user.email, firstName, lastName, theme: t }, token);
      } catch (e) {
        console.error("Error saving theme:", e);
      }
    }
  };

  const handleLogout = async () => {
    try {
      if (auth) {
        await signOut(auth);
        toast({ title: "✓ Logged out successfully", variant: "default" });
        router.push("/auth");
      }
    } catch (e) {
      toast({ title: "Error logging out", description: String(e), variant: "destructive" });
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
          <p className="text-gray-600">Please sign in to access your dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">🏥 Dashboard</h1>
            <p className="text-gray-600 dark:text-gray-300">Manage your profile, preferences, and medical information</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500 dark:text-gray-400">Welcome, {user?.email}</p>
          </div>
        </div>

        {/* Features Status Section */}
        <Card className="border-0 shadow-md bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950">
          <CardHeader className="border-b">
            <CardTitle className="text-2xl">✨ Feature Status</CardTitle>
            <CardDescription>All dashboard features are active and ready to use</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Profile Editing</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Theme Switching</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Feedback Submission</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Symptom Search</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Search History</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Responsive Design</span>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg md:col-span-2">
                <span className="text-2xl">✅</span>
                <span className="font-semibold text-gray-700 dark:text-gray-200">Dark/Light Mode Support</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Profile Section */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-blue-50 dark:bg-blue-950 border-b">
            <CardTitle className="text-2xl">👤 Profile</CardTitle>
            <CardDescription>Edit and update your personal information</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1">First Name</label>
                <Input 
                  value={firstName} 
                  onChange={e => setFirstName(e.target.value)} 
                  placeholder="Enter first name"
                  disabled={loading}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Last Name</label>
                <Input 
                  value={lastName} 
                  onChange={e => setLastName(e.target.value)} 
                  placeholder="Enter last name"
                  disabled={loading}
                  className="w-full"
                />
              </div>
            </div>
            <Button 
              onClick={saveProfile} 
              disabled={loading}
              className="w-full md:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg"
            >
              {loading ? "Saving..." : "💾 Save Profile"}
            </Button>
          </CardContent>
        </Card>

        {/* Theme Section */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-purple-50 dark:bg-purple-950 border-b">
            <CardTitle className="text-2xl">🎨 Theme</CardTitle>
            <CardDescription>Choose your preferred display theme</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-3">
              <Button 
                onClick={() => applyTheme('system')} 
                variant={theme === 'system' ? 'default' : 'outline'}
                className="px-6 py-2 rounded-lg font-semibold"
                disabled={loading}
              >
                💻 System
              </Button>
              <Button 
                onClick={() => applyTheme('light')} 
                variant={theme === 'light' ? 'default' : 'outline'}
                className="px-6 py-2 rounded-lg font-semibold"
                disabled={loading}
              >
                ☀️ Light
              </Button>
              <Button 
                onClick={() => applyTheme('dark')} 
                variant={theme === 'dark' ? 'default' : 'outline'}
                className="px-6 py-2 rounded-lg font-semibold"
                disabled={loading}
              >
                🌙 Dark
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Feedback Section */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-green-50 dark:bg-green-950 border-b">
            <CardTitle className="text-2xl">💬 Feedback</CardTitle>
            <CardDescription>Share your thoughts and help us improve</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <textarea 
              className="w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" 
              rows={5} 
              value={feedbackText} 
              onChange={e => setFeedbackText(e.target.value)}
              placeholder="Write your feedback here..."
              disabled={loading}
            />
            <Button 
              onClick={sendFeedback}
              disabled={loading}
              className="mt-4 w-full md:w-auto bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-6 rounded-lg"
            >
              {loading ? "Sending..." : "📤 Send Feedback"}
            </Button>
          </CardContent>
        </Card>

        {/* Save Symptom Search Section */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-orange-50 dark:bg-orange-950 border-b">
            <CardTitle className="text-2xl">🔍 Save Symptom Search</CardTitle>
            <CardDescription>Keep track of your medical queries and AI recommendations</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Describe Your Symptoms</label>
                <Input 
                  placeholder="e.g., Headache and fever for 2 days..." 
                  value={symptomQuery} 
                  onChange={e => setSymptomQuery(e.target.value)}
                  disabled={loading}
                  className="w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">AI Recommendation / Medicine</label>
                <Input 
                  placeholder="e.g., Consult doctor, rest, and take paracetamol..." 
                  value={aiResult} 
                  onChange={e => setAiResult(e.target.value)}
                  disabled={loading}
                  className="w-full"
                />
              </div>
              <Button 
                onClick={saveSearch}
                disabled={loading}
                className="w-full md:w-auto bg-orange-600 hover:bg-orange-700 text-white font-semibold py-2 px-6 rounded-lg"
              >
                {loading ? "Saving..." : "📝 Save Search"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Search History Section */}
        <Card className="border-0 shadow-md">
          <CardHeader className="bg-indigo-50 dark:bg-indigo-950 border-b">
            <CardTitle className="text-2xl">📋 Search History</CardTitle>
            <CardDescription>Your past searches and medical queries</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {searchHistory.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500 dark:text-gray-400 text-lg">No search history yet</p>
                <p className="text-gray-400 text-sm">Start by saving a symptom search above</p>
              </div>
            ) : (
              <div className="space-y-4">
                {searchHistory.map((item, i) => (
                  <div key={i} className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                    <div className="font-semibold text-gray-900 dark:text-white mb-2">
                      Query: {item.query}
                    </div>
                    {item.result && (
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        Result: {item.result}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <Button 
              onClick={clearHistory}
              disabled={loading || searchHistory.length === 0}
              variant="outline"
              className="mt-6 w-full md:w-auto text-red-600 border-red-600 hover:bg-red-50 dark:hover:bg-red-950 font-semibold py-2 px-6 rounded-lg"
            >
              🗑️ Clear History
            </Button>
          </CardContent>
        </Card>

          {/* Logout Section */}
          <div className="flex justify-end gap-4 mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <Button 
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded-lg"
            >
              🚪 Logout
            </Button>
          </div>
      </div>
    </div>
  );
}
