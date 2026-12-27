import React from 'react';

export interface NavItem {
  title: string;
  icon: React.ElementType;
  href: string;
  subItems?: string[];
}

export interface Metric {
  label: string;
  value: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
  icon: React.ElementType;
  color?: string;
}
