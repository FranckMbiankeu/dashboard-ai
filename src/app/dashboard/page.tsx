'use client';

import React, { useEffect, useState } from 'react';
import SalesChart from '@/components/dashboard/SalesChart';
import ProductsChart from '@/components/dashboard/ProductsChart';

// Define types for our data
interface IStats {
  totalSales: {
    amount: number;
    currency: string;
  };
  uniqueVisitors: number;
  orders: number;
  conversionRate: number;
}

type IInsights = string[];

const DashboardPage = () => {
  const [stats, setStats] = useState<IStats | null>(null);
  const [insights, setInsights] = useState<IInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsResponse, insightsResponse] = await Promise.all([
          fetch('http://localhost:3001/api/stats'),
          fetch('http://localhost:3001/api/insights'),
        ]);

        if (!statsResponse.ok || !insightsResponse.ok) {
          throw new Error('Failed to fetch data');
        }

        const statsData = await statsResponse.json();
        const insightsData = await insightsResponse.json();

        setStats(statsData);
        setInsights(insightsData);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return <div className="text-center text-gray-500">Chargement des données...</div>;
  }

  if (error) {
    return <div className="text-center text-red-500">Erreur: {error}</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Tableau de Bord Principal</h1>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400">Ventes Totales</h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats?.totalSales.currency}{stats?.totalSales.amount.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400">Visiteurs Uniques</h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats?.uniqueVisitors.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400">Commandes</h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats?.orders.toLocaleString()}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-600 dark:text-gray-400">Taux de Conversion</h3>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats?.conversionRate}%</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Prévisions de Ventes (IA)</h3>
          <SalesChart />
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Meilleurs Produits</h3>
          <ProductsChart />
        </div>
      </div>

       {/* AI Insights */}
       <div className="mt-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Insights de l'IA</h3>
          <ul className="space-y-2 text-gray-700 dark:text-gray-300">
            {insights?.map((insight, index) => (
              <li key={index}>- {insight}</li>
            ))}
          </ul>
        </div>
    </div>
  );
};

export default DashboardPage;
