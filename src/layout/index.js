import React from 'react';
import Footer from '../components/footer';
import Header from '../components/header';
import './fonts.scss';
import './layout.scss';
import './theme.scss';

const MainLayout = ({ children }) => (
  <div className="container is-max-desktop">
    <Header />
    {children}
    <Footer />
  </div>
);

export default MainLayout;
