"use client";
import { TrendingUp } from 'lucide-react';
import { Card } from '../Card';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const data = {
  labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'],
  datasets: [
    {
      label: 'Revenue',
      data: [100, 150, 130, 180, 200, 170, 220],
      borderColor: '#2563eb',
      backgroundColor: 'rgba(37, 99, 235, 0.2)',
      tension: 0.4,
      fill: true,
    },
  ],
};

const options = {
  responsive: true,
  plugins: {
    legend: { position: 'top' as const },
    title: { display: true, text: 'Revenue Trends' },
  },
};

export function ReportsCard() {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-blue-500" /> Reports
        </span>
      }
    >
      <Line data={data} options={options} />
    </Card>
  );
}
