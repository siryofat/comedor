import { describe, expect, it } from 'vitest'
import { menuIndex } from '../src/lib/menu'
import { buildDailyMenuMessage, dayUrl } from './message'

describe('buildDailyMenuMessage', () => {
  const day = menuIndex.schoolDays[0]

  it('includes the three courses, kcal and the day link', () => {
    const msg = buildDailyMenuMessage(day)
    const lunch = day.menu.school_lunch
    expect(msg).toContain(lunch.first_course)
    expect(msg).toContain(lunch.main_course)
    expect(msg).toContain(lunch.dessert)
    expect(msg).toContain(`${lunch.nutrition.energy_kcal} kcal`)
    expect(msg).toContain(dayUrl(day.date))
  })

  it('escapes HTML in dish names', () => {
    const tricky = structuredClone(day)
    tricky.menu.school_lunch.main_course = 'Arroz <b> & pollo'
    expect(buildDailyMenuMessage(tricky)).toContain('Arroz &lt;b&gt; &amp; pollo')
  })
})
