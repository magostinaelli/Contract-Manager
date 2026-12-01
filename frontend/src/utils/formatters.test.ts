import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatDate,
  getBadgeClass,
  getStatusLabel,
} from './formatters'

describe('formatCurrency', () => {
  it('formatea un monto en pesos argentinos', () => {
    const result = formatCurrency(1500.5)
    expect(result).toContain('1.500,50')
    expect(result).toContain('$')
  })

  it('trata un valor falsy como cero', () => {
    expect(formatCurrency(0)).toContain('0,00')
    expect(formatCurrency(NaN)).toContain('0,00')
  })
})

describe('formatDate', () => {
  it('convierte yyyy-mm-dd a dd/mm/yyyy', () => {
    expect(formatDate('2026-12-31')).toBe('31/12/2026')
  })

  it('devuelve cadena vacía si no hay fecha', () => {
    expect(formatDate('')).toBe('')
  })
})

describe('getBadgeClass', () => {
  it.each([
    ['DRAFT', 'badge badge-draft'],
    ['ACTIVE', 'badge badge-success'],
    ['EXPIRING_SOON', 'badge badge-warning'],
    ['EXPIRED', 'badge badge-danger'],
    ['UNDER_RENEWAL', 'badge badge-info'],
  ])('%s -> %s', (status, expected) => {
    expect(getBadgeClass(status)).toBe(expected)
  })

  it('usa la clase base para un estado desconocido', () => {
    expect(getBadgeClass('OTRO')).toBe('badge')
  })
})

describe('getStatusLabel', () => {
  it.each([
    ['DRAFT', 'BORRADOR'],
    ['ACTIVE', 'ACTIVO'],
    ['EXPIRING_SOON', 'POR VENCER'],
    ['EXPIRED', 'VENCIDO'],
    ['UNDER_RENEWAL', 'EN RENOVACIÓN'],
  ])('%s -> %s', (status, expected) => {
    expect(getStatusLabel(status)).toBe(expected)
  })

  it('devuelve el mismo valor si el estado no se conoce', () => {
    expect(getStatusLabel('OTRO')).toBe('OTRO')
  })
})