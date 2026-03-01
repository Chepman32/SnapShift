import React from 'react';
import { HomeScreen } from '../HomeScreen/HomeScreen';

export const ConversionScreen: React.FC<{ active: boolean }> = ({ active }) => {
  return <HomeScreen active={active} />;
};
