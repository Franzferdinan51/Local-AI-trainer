
import React from 'react';
import { Page } from '../types';
import { NAV_ITEMS, ICONS } from '../constants';

interface SidebarProps {
  activePage: Page;
  setActivePage: (page: Page) => void;
}

const NavItem: React.FC<{
    item: { id: Page; name: string; icon: JSX.Element };
    isActive: boolean;
    onClick: () => void;
}> = ({ item, isActive, onClick }) => {
    return (
        <a
            href="#"
            onClick={(e) => {
                e.preventDefault();
                onClick();
            }}
            className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-colors duration-200 ${
                isActive ? 'bg-primary-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
        >
            <svg className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {item.icon}
            </svg>
            <span>{item.name}</span>
        </a>
    );
};

const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage }) => {
  return (
    <div className="flex flex-col w-64 bg-gray-800 border-r border-gray-700">
      <div className="flex items-center justify-center h-20 border-b border-gray-700">
        <svg className="h-8 w-8 text-primary-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
        <span className="ml-3 text-2xl font-bold text-white">LocalTrain</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        <nav>
            {NAV_ITEMS.map((item) => (
                <NavItem 
                    key={item.id}
                    item={item}
                    isActive={activePage === item.id}
                    onClick={() => setActivePage(item.id)}
                />
            ))}
        </nav>
      </div>
      <div className="p-4 border-t border-gray-700">
         <a href="#" className="flex items-center px-4 py-3 text-sm font-medium rounded-lg text-gray-300 hover:bg-gray-700 hover:text-white">
            <svg className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {ICONS.settings}
            </svg>
            <span>Settings</span>
        </a>
      </div>
    </div>
  );
};

export default Sidebar;
