import React from 'react';
import Link from 'next/link';

const Sidebar = () => {
  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col">
      <div className="h-16 flex items-center justify-center text-2xl font-bold">
        <Link href="/dashboard">AI-Dash</Link>
      </div>
      <nav className="flex-1 px-4 py-8 space-y-2">
        <Link href="/dashboard" className="flex items-center px-4 py-2 text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
          Tableau de bord
        </Link>
        <Link href="/dashboard/sales" className="flex items-center px-4 py-2 text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
          Ventes
        </Link>
        <Link href="/dashboard/products" className="flex items-center px-4 py-2 text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
          Produits
        </Link>
        <Link href="/dashboard/customers" className="flex items-center px-4 py-2 text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
          Clients
        </Link>
        <Link href="/dashboard/settings" className="flex items-center px-4 py-2 text-gray-300 hover:bg-gray-700 hover:text-white rounded-md">
          Paramètres
        </Link>
      </nav>
    </aside>
  );
};

export default Sidebar;
