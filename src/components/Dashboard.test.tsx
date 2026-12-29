import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { addDays, format } from 'date-fns';
import { getEndOfWeek, getStartOfWeek } from '@/lib/date-utils';
import { SeasonProvider } from '@/contexts/SeasonContext';
import Dashboard from './Dashboard';

let scheduleDocs: Array<{ id: string; data: () => Record<string, unknown> }> = [];
const clientDocs = [
  {
    id: 'client-1',
    data: () => ({ name: 'Cliente Sabado', musicStyle: 'LMD' }),
  },
];

jest.mock('../config/firebase', () => ({ db: {} }));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db: unknown, name: string) => ({ path: name })),
  getDocs: jest.fn(async (colRef: { path?: string }) => {
    if (colRef?.path === 'clients') {
      return { size: clientDocs.length, docs: clientDocs };
    }
    if (colRef?.path === 'schedules_natal') {
      return { size: scheduleDocs.length, docs: scheduleDocs };
    }
    return { size: 0, docs: [] };
  }),
  Timestamp: class {},
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ logout: jest.fn() }),
}));

jest.mock('react-router-dom', () => {
  const ReactLib = jest.requireActual('react');
  return {
    Link: ({ children, to }: { children: React.ReactNode; to: string }) =>
      ReactLib.createElement('a', { href: to }, children),
  };
});

jest.mock('recharts', () => {
  const ReactLib = jest.requireActual('react');
  return {
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement('div', null, children),
    BarChart: ({ data, children }: { data: unknown; children: React.ReactNode }) =>
      ReactLib.createElement(
        'div',
        { 'data-testid': 'bar-chart', 'data-chart': JSON.stringify(data) },
        children,
      ),
    Bar: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement('div', null, children),
    Cell: (props: { className?: string; onClick?: () => void }) =>
      ReactLib.createElement('button', {
        type: 'button',
        'data-testid': 'bar-cell',
        className: props.className,
        onClick: props.onClick,
      }),
    XAxis: () => null,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: () => null,
    PieChart: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement('div', null, children),
    Pie: () => null,
  };
});

jest.mock('@/components/ui/dialog', () => {
  const ReactLib = jest.requireActual('react');
  const Container = ({ children }: { children: React.ReactNode }) =>
    ReactLib.createElement('div', null, children);
  return {
    Dialog: ({ open, children }: { open: boolean; children: React.ReactNode }) =>
      open ? ReactLib.createElement('div', null, children) : null,
    DialogContent: Container,
    DialogDescription: Container,
    DialogHeader: Container,
    DialogTitle: Container,
  };
});

jest.mock('./ScheduleList', () => ({ ScheduleList: () => null }));
jest.mock('./ClientList', () => ({ ClientList: () => null }));
jest.mock('./PlaylistAdoptionCard', () => ({ PlaylistAdoptionCard: () => null }));
jest.mock('./ReportGenerator', () => ({ ReportGenerator: () => null }));
jest.mock('./ThemeToggle', () => ({ ThemeToggle: () => null }));
jest.mock('./ImportClientsDialog', () => ({ ImportClientsDialog: () => null }));

jest.mock('./CreateScheduleDialog', () => {
  const ReactLib = jest.requireActual('react');
  return {
    CreateScheduleDialog: ({ onScheduleCreated }: { onScheduleCreated?: () => void }) =>
      ReactLib.createElement(
        'button',
        { type: 'button', onClick: onScheduleCreated },
        'simular-criacao',
      ),
  };
});

describe('Dashboard', () => {
  beforeEach(() => {
    scheduleDocs = [];
  });

  test('refreshes the weekly card and shows a newly created saturday schedule in the day dialog', async () => {
    const { container } = render(
      <SeasonProvider>
        <Dashboard />
      </SeasonProvider>,
    );

    await screen.findByText('Validade Próxima (Semana)');

    const getWeeklyChartData = () => {
      const chart = screen.getAllByTestId('bar-chart')[0];
      return JSON.parse(chart.getAttribute('data-chart') ?? '[]') as Array<{
        name: string;
        count: number;
        clients?: Array<{ name: string }>;
      }>;
    };

    await waitFor(() => expect(getWeeklyChartData()[6].count).toBe(0));

    const weekEnd = getEndOfWeek(new Date());
    const scheduleStart = format(addDays(getStartOfWeek(new Date()), 1), 'yyyy-MM-dd');
    const scheduleEnd = format(weekEnd, 'yyyy-MM-dd');

    scheduleDocs = [
      {
        id: 'sched-1',
        data: () => ({
          client: 'client-1',
          clientName: 'Cliente Sabado',
          musicStyle: 'LMD',
          startDate: scheduleStart,
          endDate: scheduleEnd,
          period: 'Período 1',
          broadcast: '100% Natal',
          playlistTypes: ['Vocal'],
          status: 'scheduled',
          validadeTratada: false,
        }),
      },
    ];

    fireEvent.click(screen.getByText('simular-criacao'));

    await waitFor(() => {
      const saturday = getWeeklyChartData()[6];
      expect(saturday.count).toBe(1);
      expect(saturday.clients?.[0]?.name).toBe('Cliente Sabado');
    });

    const saturdayCell = within(screen.getAllByTestId('bar-chart')[0]).getAllByTestId('bar-cell')[6];
    fireEvent.click(saturdayCell);

    expect(await screen.findByText('Cliente Sabado')).toBeInTheDocument();
    expect(container.textContent).toContain('Sáb');
  });
});
