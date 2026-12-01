import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ConfirmModal } from './ConfirmModal'

const setup = (props: Partial<React.ComponentProps<typeof ConfirmModal>> = {}) => {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  render(
    <ConfirmModal
      title="Eliminar contrato"
      message="Esta acción no se puede deshacer."
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  )

  return { onConfirm, onCancel }
}

describe('ConfirmModal', () => {
  it('muestra el título y el mensaje', () => {
    setup()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('Eliminar contrato')).toBeInTheDocument()
    expect(screen.getByText('Esta acción no se puede deshacer.')).toBeInTheDocument()
  })

  it('llama a onConfirm al confirmar', () => {
    const { onConfirm } = setup()

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('llama a onCancel al cancelar', () => {
    const { onCancel } = setup()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('usa las etiquetas personalizadas', () => {
    setup({ confirmLabel: 'Eliminar', cancelLabel: 'Volver' })

    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver' })).toBeInTheDocument()
  })

  it('deshabilita los botones y muestra "Eliminando..." mientras carga', () => {
    setup({ loading: true })

    expect(screen.getByRole('button', { name: 'Eliminando...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled()
  })

  it('cierra al hacer clic fuera del modal, salvo que esté cargando', () => {
    const { onCancel } = setup()

    fireEvent.mouseDown(screen.getByRole('presentation'))

    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('no cierra al hacer clic fuera mientras carga', () => {
    const { onCancel } = setup({ loading: true })

    fireEvent.mouseDown(screen.getByRole('presentation'))

    expect(onCancel).not.toHaveBeenCalled()
  })
})