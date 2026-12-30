import { Bell, BookOpen, CalendarDays, ChartNoAxesColumn, Columns3, Filter, HeartPulse, Landmark, Mail, MapPin, MessageCircle, MessageSquareText, Phone, Radio, Repeat, ShoppingBag, Smartphone, TrendingUp, Umbrella, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import type { By, Industry } from '@/lib/types'
const MARK: Record<Industry['icon'], LucideIcon> = { bank: Landmark, umbrella: Umbrella, growth: TrendingUp, bag: ShoppingBag, heart: HeartPulse, food: UtensilsCrossed }
export const Mark = ({ icon, colour }: { icon: Industry['icon']; colour?: string }) => { const I = MARK[icon]; return <span className="mark" style={colour ? { background: colour } : undefined} aria-hidden><I size={18} strokeWidth={2} /></span> }
const WAY: Record<By, LucideIcon> = { Call: Phone, WhatsApp: MessageCircle, SMS: MessageSquareText, Email: Mail, 'App message': Smartphone, 'In person': MapPin }
export const Way = ({ by }: { by: By }) => { const I = WAY[by] ?? Bell; return <I size={16} aria-hidden /> }
export const NAV = { today: CalendarDays, pipeline: Columns3, people: Users, funnel: Filter, channels: Radio, after: Repeat, reminders: Bell, why: BookOpen, chart: ChartNoAxesColumn }
