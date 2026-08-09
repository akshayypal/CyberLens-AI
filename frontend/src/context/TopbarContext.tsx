import React, { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

interface TopbarContextType {
  topbarAction: ReactNode | null;
  setTopbarAction: (action: ReactNode | null) => void;
}

const TopbarContext = createContext<TopbarContextType>({
  topbarAction: null,
  setTopbarAction: () => {},
});

export const useTopbar = () => useContext(TopbarContext);

export const TopbarProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [topbarAction, setTopbarAction] = useState<ReactNode | null>(null);

  return (
    <TopbarContext.Provider value={{ topbarAction, setTopbarAction }}>
      {children}
    </TopbarContext.Provider>
  );
};
