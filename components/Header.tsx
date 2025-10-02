
import React from 'react';
import { Page } from '../types';
import { PAGE_TITLES } from '../constants';

interface HeaderProps {
    currentPage: Page;
}

const Header: React.FC<HeaderProps> = ({ currentPage }) => {
  return (
    <header className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
      <h1 className="text-2xl font-semibold text-gray-100">{PAGE_TITLES[currentPage]}</h1>
      <div className="flex items-center space-x-4">
        <button className="relative p-2 text-gray-400 hover:text-white focus:outline-none">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
        </button>
        <img className="h-8 w-8 rounded-full object-cover" src="https://picsum.photos/100" alt="User" />
      </div>
    </header>
  );
};

export default Header;
