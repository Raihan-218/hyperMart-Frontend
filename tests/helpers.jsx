import { render } from '@testing-library/react';
import { AxiosError } from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { CartProvider } from '../src/context/CartProvider.jsx';
import api from '../src/services/api.js';

let routes = {};
let requests = [];

// Example: mockApi({ 'get /carts': () => [200, { cartItems: [] }] })
export const mockApi = (handlers) => { Object.assign(routes, handlers); };

// The query sent with each request to one endpoint
export const queriesTo = (endpoint) => requests.filter((request) => request.endpoint === endpoint).map(({ params }) => params);

// The bodies sent to one endpoint, e.g. sentTo('post /users/login')
export const sentTo = (endpoint) => requests.filter((request) => request.endpoint === endpoint).map(({ body }) => body);

export const resetApi = () => {
  routes = {};
  requests = [];
  api.defaults.adapter = async (config) => {
    const endpoint = `${config.method} ${config.url}`;
    const body = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
    const params = { ...config.params };
    requests.push({ endpoint, body, params });
    const [status, data] = (await routes[endpoint]?.(body, params)) ?? [404, { message: `No mock for ${endpoint}` }];
    const response = { status, data, headers: {}, config };
    if (status >= 400) throw new AxiosError(`Request failed with status code ${status}`, 'ERR', config, null, response);
    return response;
  };
};

export const USER = {
  _id: 'user-1',
  fullName: 'Asha',
  email: 'asha@example.com',
  phoneNumber: '9876543210',
  address: { street: '1 Main Road', city: 'Kochi', state: 'Kerala', postalCode: '682001', country: 'India' },
};
export const signIn = () => mockApi({ 'get /users/me': () => [200, { user: USER }] });

// pages: { '/path': <Page /> }
export const renderPages = (pages, startAt) => render(
  <MemoryRouter initialEntries={[startAt]}>
    <AuthProvider>
      <CartProvider>
        <Routes>
          {Object.entries(pages).map(([path, element]) => <Route key={path} path={path} element={element} />)}
        </Routes>
      </CartProvider>
    </AuthProvider>
  </MemoryRouter>
);
