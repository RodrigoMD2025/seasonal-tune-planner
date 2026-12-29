import React from 'react';
import { render, screen } from '@testing-library/react';
import { ClientList } from './ClientList';
import { SeasonProvider } from '@/contexts/SeasonContext';
import '@testing-library/jest-dom';

describe('ClientList', () => {
  test('renders ClientList component', () => {
    render(
      <SeasonProvider>
        <ClientList />
      </SeasonProvider>,
    );
    const linkElement = screen.getByText(/Clientes Cadastrados/i);
    expect(linkElement).toBeInTheDocument();
  });
});