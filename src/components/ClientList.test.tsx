import React from 'react';
import { render, screen } from '@testing-library/react';
import { ClientList } from './ClientList';
import { SeasonProvider } from '@/contexts/SeasonContext';
import '@testing-library/jest-dom';

jest.mock('../config/firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  getDocs: jest.fn().mockResolvedValue({ docs: [] }),
  Timestamp: class {},
  deleteDoc: jest.fn(),
  doc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
}));

describe('ClientList', () => {
  test('renders ClientList component', async () => {
    render(
      <SeasonProvider>
        <ClientList />
      </SeasonProvider>,
    );
    const heading = await screen.findByText(/Clientes Cadastrados/i);
    expect(heading).toBeInTheDocument();
  });
});