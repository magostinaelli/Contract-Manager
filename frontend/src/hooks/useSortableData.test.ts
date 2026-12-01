import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSortableData } from './useSortableData'

interface Item {
  name: string
  amount: number
}

const data: Item[] = [
  { name: 'B', amount: 20 },
  { name: 'A', amount: 30 },
  { name: 'C', amount: 10 },
]

const comparators = {
  name: (a: Item, b: Item) => a.name.localeCompare(b.name),
  amount: (a: Item, b: Item) => a.amount - b.amount,
}

type Column = 'name' | 'amount'

const setup = () =>
  renderHook(() => useSortableData<Item, Column>(data, comparators, 'name'))

describe('useSortableData', () => {
  it('ordena ascendente por la columna inicial', () => {
    const { result } = setup()

    expect(result.current.sortedData.map((i) => i.name)).toEqual(['A', 'B', 'C'])
    expect(result.current.sortDirection).toBe('asc')
  })

  it('invierte la dirección al ordenar dos veces por la misma columna', () => {
    const { result } = setup()

    act(() => result.current.handleSort('name'))

    expect(result.current.sortDirection).toBe('desc')
    expect(result.current.sortedData.map((i) => i.name)).toEqual(['C', 'B', 'A'])
  })

  it('al cambiar de columna vuelve a ascendente', () => {
    const { result } = setup()

    act(() => result.current.handleSort('name'))
    act(() => result.current.handleSort('amount'))

    expect(result.current.sortColumn).toBe('amount')
    expect(result.current.sortDirection).toBe('asc')
    expect(result.current.sortedData.map((i) => i.amount)).toEqual([10, 20, 30])
  })

  it('no modifica el arreglo original', () => {
    const { result } = setup()

    expect(result.current.sortedData).not.toBe(data)
    expect(data.map((i) => i.name)).toEqual(['B', 'A', 'C'])
  })

  it('muestra el indicador solo en la columna activa', () => {
    const { result } = setup()

    expect(result.current.sortIndicator('name')).toBe(' ▲')
    expect(result.current.sortIndicator('amount')).toBe('')

    act(() => result.current.handleSort('name'))

    expect(result.current.sortIndicator('name')).toBe(' ▼')
  })
})