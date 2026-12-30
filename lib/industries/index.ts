import type { Industry } from '../types.ts'
import { bank } from './bank.ts'
import { insurance } from './insurance.ts'
import { wealth } from './wealth.ts'
import { goods } from './goods.ts'
import { hospital } from './hospital.ts'
import { food } from './food.ts'
export const INDUSTRIES: Industry[] = [bank, insurance, wealth, goods, hospital, food]
export const industryOf = (key: string) => INDUSTRIES.find(i => i.key === key)
