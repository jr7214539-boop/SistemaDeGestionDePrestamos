import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import NoticeProvider from './components/NoticeProvider';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <NoticeProvider><App /></NoticeProvider>
  </React.StrictMode>
);
