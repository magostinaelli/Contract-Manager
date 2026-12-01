import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { apiClient } from './apiClient'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiClient', () => {
  it('agrega el token en el encabezado Authorization', async () => {
    localStorage.setItem('token', 'abc123')
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]))

    await apiClient('/contracts')

    const [url, options] = vi.mocked(fetch).mock.calls[0]
    expect(url).toEqual(expect.stringContaining('/contracts'))
    expect((options as RequestInit).headers).toMatchObject({
      Authorization: 'Bearer abc123',
      'Content-Type': 'application/json',
    })
  })

  it('no envía Authorization si no hay token', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]))

    await apiClient('/contracts')

    const options = vi.mocked(fetch).mock.calls[0][1] as RequestInit
    expect(options.headers).not.toHaveProperty('Authorization')
  })

  it('devuelve el JSON de una respuesta exitosa', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([{ id: 1 }]))

    await expect(apiClient('/contracts')).resolves.toEqual([{ id: 1 }])
  })

  it('devuelve undefined ante un 204 sin cuerpo', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }))

    await expect(apiClient('/contracts/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('lanza un Error con el mensaje del campo "error"', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: 'Contract not found: 99' }, 404),
    )

    await expect(apiClient('/contracts/99')).rejects.toThrow('Contract not found: 99')
  })

  it('conserva los errores por campo y usa el primero como mensaje', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ taxId: 'El DNI debe tener 7 u 8 dígitos' }, 400),
    )

    await expect(apiClient('/clients', { method: 'POST' })).rejects.toMatchObject({
      message: 'El DNI debe tener 7 u 8 dígitos',
      fieldErrors: { taxId: 'El DNI debe tener 7 u 8 dígitos' },
    })
  })

  it('usa el statusText si el cuerpo del error no es JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response('no es json', { status: 500, statusText: 'Internal Server Error' }),
    )

    await expect(apiClient('/contracts')).rejects.toThrow('Internal Server Error')
  })
})