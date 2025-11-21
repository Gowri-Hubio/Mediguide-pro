
"use client";

import type { FC } from 'react';
import { useState } from 'react';
import { Logo } from './icons';
import { LanguageToggle } from './language-toggle';
import { translations } from '@/lib/translations';
import { useAuth, useUser } from '@/firebase';
import { signOut, updatePassword } from 'firebase/auth';
import { Button } from './ui/button';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from './ui/dialog';
import { Input } from './ui/input';
import { Avatar } from './ui/avatar';
import { useToast } from '@/hooks/use-toast';

type Language = 'en' | 'ta';

interface AppHeaderProps {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const AppHeader: FC<AppHeaderProps> = ({ language, setLanguage }) => {
  const t = translations[language];
  const auth = useAuth();
  const { user } = useUser();
  const toast = useToast().toast;
  const router = useRouter();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleLogout = async () => {
    if (auth) {
      await signOut(auth);
      router.push('/auth');
    }
  };

  const handleOpenProfile = () => {
    if (user) {
      setFirstName(user.displayName ? user.displayName.split(' ')[0] : '');
      setLastName(user.displayName ? user.displayName.split(' ').slice(1).join(' ') : '');
    }
  };

  const handleSaveProfile = async () => {
    if (!user || !auth) {
      toast({ title: 'Not signed in', description: 'Please sign in to update your profile.', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      const idToken = await auth.currentUser?.getIdToken();
      await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ firstName: firstName || null, lastName: lastName || null, email: user.email || null }),
      });

      // change password if provided
      if (newPassword) {
        if (newPassword !== confirmPassword) {
          toast({ title: 'Password mismatch', description: 'New password and confirm do not match.', variant: 'destructive' });
          setSaving(false);
          return;
        }
        const currentUser = auth.currentUser;
        if (currentUser) {
          await updatePassword(currentUser, newPassword);
        }
      }

      toast({ title: 'Profile updated', description: 'Your profile changes were saved.', variant: 'default' });
    } catch (err: any) {
      console.error('Profile save error', err);
      toast({ title: 'Update failed', description: String(err?.message || err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2">
          <Logo className="h-8 w-8 text-primary" />
          <span className="font-headline text-xl font-bold">{t.title}</span>
        </div>
        <div className="flex items-center gap-4">
          <LanguageToggle language={language} setLanguage={setLanguage} />

          <Dialog>
            <DialogTrigger asChild>
              <div className="flex flex-col items-center cursor-pointer" onClick={handleOpenProfile} aria-label="Profile">
                <Button variant="ghost" size="icon">
                  {user?.photoURL ? (
                    <Avatar src={user.photoURL} alt={user.displayName || 'User'} />
                  ) : (
                    <UserIcon className="h-5 w-5" />
                  )}
                </Button>
                <span className="text-xs mt-1 text-foreground/80 max-w-[120px] truncate text-center">
                  {user?.displayName ?? user?.email ?? 'Guest'}
                </span>
              </div>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Profile Settings</DialogTitle>
                <DialogDescription>Update your name, password and view user details.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div>
                  <label className="block text-sm font-medium mb-1">First name</label>
                  <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Last name</label>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Email</label>
                  <Input value={user?.email || ''} disabled />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">New password</label>
                  <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Leave empty to keep current" />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Confirm password</label>
                  <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleSaveProfile} disabled={saving} className="bg-blue-600">{saving ? 'Saving...' : 'Save'}</Button>
                  <DialogClose asChild>
                    <Button variant="outline">Close</Button>
                  </DialogClose>
                </div>
                <div className="text-xs text-gray-500">UID: {user?.uid}</div>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Log Out">
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
