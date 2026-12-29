import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { LoginPage } from './Login';
import { SeasonProvider } from '@/contexts/SeasonContext';

jest.mock('@/config/firebase', () => ({ auth: {} }));
jest.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: jest.fn(),
}));
jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));
jest.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => null }));

describe('LoginPage seasonal theming', () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.season;
  });

  afterEach(() => {
    delete document.documentElement.dataset.season;
  });

  test('applies the selected season palette to the panel, root theme and submit button', () => {
    const { container } = render(
      <SeasonProvider>
        <LoginPage />
      </SeasonProvider>,
    );

    const aside = container.querySelector('aside');
    const emailInput = screen.getByLabelText('E-mail');
    expect(document.documentElement).toHaveAttribute('data-season', 'natal');
    expect(aside).toHaveClass('from-emerald-800');
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveClass('bg-gradient-christmas');
    expect(emailInput).toHaveClass('bg-emerald-100');

    fireEvent.click(screen.getByLabelText('🎭 Carnaval'));
    expect(document.documentElement).toHaveAttribute('data-season', 'carnaval');
    expect(aside).toHaveClass('from-purple-800');
    expect(aside).toHaveClass('via-fuchsia-900');
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveClass('from-purple-700');
    expect(emailInput).toHaveClass('bg-fuchsia-200');
    expect(screen.getByLabelText('🎭 Carnaval').closest('label')).toHaveClass('border-fuchsia-600');

    fireEvent.click(screen.getByLabelText('🌽 São João'));
    expect(document.documentElement).toHaveAttribute('data-season', 'sao-joao');
    expect(aside).toHaveClass('from-red-900');
    expect(aside).toHaveClass('to-amber-950');
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveClass('from-red-800');
    expect(emailInput).toHaveClass('bg-orange-200');
    expect(screen.getByLabelText('🌽 São João').closest('label')).toHaveClass('border-orange-600');
  });
});
