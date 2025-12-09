
import { useState } from 'react';

export const useStoryNavigation = (totalPages: number) => {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);

  const goToNext = () => {
    if (currentPageIndex < totalPages - 1) {
      setCurrentPageIndex(prev => prev + 1);
      return currentPageIndex + 1; // Return new index for sync
    }
    return currentPageIndex;
  };

  const goToPrev = () => {
    if (currentPageIndex > 0) {
      setCurrentPageIndex(prev => prev - 1);
      return currentPageIndex - 1; // Return new index for sync
    }
    return currentPageIndex;
  };

  const setPage = (index: number) => {
    if (index >= 0 && index < totalPages) {
      setCurrentPageIndex(index);
    }
  };

  return {
    currentPageIndex,
    setCurrentPageIndex: setPage,
    goToNext,
    goToPrev,
    isFirstPage: currentPageIndex === 0,
    isLastPage: currentPageIndex === totalPages - 1
  };
};
