"use client";
import React from 'react';
import {
  Building2,
  BookOpen,
  BookPlus,
  CalendarClock,
  Mic,
  Video,
  Music,
  Bell,
  CalendarDays,
  CalendarPlus,
  Briefcase,
  Heart,
  Sparkles,
  ClipboardCheck,
  HeartHandshake,
  Baby,
  Users,
  Droplets,
  Gift,
  Image as ImageIcon,
  MessageCircle,
  PhoneCall,
  Headset,
  Sliders,
  Wallet,
  Wand2,
  Award,
  Shield,
  CreditCard,
  Calendar,
  DollarSign,
  Settings,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ComponentType<any>> = {
  Building2,
  BookOpen,
  BookPlus,
  CalendarClock,
  Mic,
  Video,
  Music,
  Bell,
  CalendarDays,
  CalendarPlus,
  Briefcase,
  Heart,
  Sparkles,
  ClipboardCheck,
  HeartHandshake,
  Baby,
  Users,
  Droplets,
  Gift,
  Image: ImageIcon,
  MessageCircle,
  PhoneCall,
  Headset,
  Sliders,
  Wallet,
  Wand2,
  Award,
  Shield,
  CreditCard,
  Calendar,
  DollarSign,
  Settings,
};

export function AdminIcon({
  name,
  className,
  size = 18,
  color,
  strokeWidth = 2,
}: {
  name: string;
  className?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const IconComp = ICON_MAP[name] || Settings;
  return <IconComp className={className} size={size} color={color} strokeWidth={strokeWidth} />;
}
