"use client";
import { BarChart2 } from 'lucide-react';
import { Card } from '../Card';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const data = {
  labels: ['Product A', 'Product B', 'Product C', 'Product D', 'Product E'],
  datasets: [
    {
      label: 'Units Sold',
      data: [120, 90, 150, 80, 110],
      backgroundColor: [
        '#22c55e',
        '#4ade80',
        '#16a34a',
        '#bbf7d0',
        '#166534',
      ],
    },
  ],
};

const options = {
  responsive: true,
  plugins: {
    legend: { position: 'top' as const },
    title: { display: true, text: 'Top Products' },
  },
};

export function TopProductsCard() {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-green-500" /> Top Products
        </span>
      }
    >
      <Bar data={data} options={options} />
    </Card>
  );
}
