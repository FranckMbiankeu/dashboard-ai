'use client';

import React from 'react';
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

const ProductsChart = () => {
  const data = {
    labels: ['Produit A', 'Produit B', 'Produit C', 'Produit D', 'Produit E'],
    datasets: [
      {
        label: 'Unités Vendues',
        data: [120, 95, 75, 60, 40],
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        display: false,
      },
      title: {
        display: false,
      },
    },
    scales: {
        y: {
            beginAtZero: true
        }
    }
  };

  return <Bar options={options} data={data} />;
};

export default ProductsChart;
