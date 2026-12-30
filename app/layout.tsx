import '@fontsource-variable/inter'
import './globals.css'
import { headers } from 'next/headers'
export const metadata = { title: 'Six industry CRMs', description: 'One CRM engine, shaped for six industries: bank, insurance, wealth, consumer goods, hospital and restaurants.' }
export default async function Root({ children }: { children: React.ReactNode }) { await headers(); return <html lang="en"><body>{children}</body></html> }
