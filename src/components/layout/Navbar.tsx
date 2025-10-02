import React from 'react';

const Navbar = () => {
  return (
    <nav className="bg-white dark:bg-gray-800 shadow-md h-16 flex items-center justify-between px-6">
      <div className="text-lg font-semibold text-gray-800 dark:text-white">Tableau de Bord</div>
      <div>
        {/* User avatar or menu can go here */}
        <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full"></div>
      </div>
    </nav>
  );
};

export default Navbar;
