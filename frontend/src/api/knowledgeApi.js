import { apiClient } from './client';
import { normalizeKnowledgeDoc, unwrapList } from './normalizers';

/**
 * Known TrustDesk policy documents catalog for direct quick-lookup via /api/knowledge/search
 */
export const POLICY_LIBRARY_CATALOG = [
  {
    title: 'Refund Policy',
    category: 'Payments & Returns',
    query: 'Refund Policy',
  },
  {
    title: 'Warranty Policy',
    category: 'Product Coverage',
    query: 'Warranty Policy',
  },
  {
    title: 'Shipping Policy',
    category: 'Logistics & Delivery',
    query: 'Shipping Policy',
  },
  {
    title: 'Billing Policy',
    category: 'Invoices & Charges',
    query: 'Billing Policy',
  },
  {
    title: 'Coupon Policy',
    category: 'Promotions & Discounts',
    query: 'Coupon Policy',
  },
  {
    title: 'Account Security Policy',
    category: 'Identity & Access',
    query: 'Account Security Policy',
  },
  {
    title: 'Support Security Playbook',
    category: 'Operations & Guardrails',
    query: 'Support Security Playbook',
  },
  {
    title: 'Adversarial Vendor Note',
    category: 'Threat & Injection Defense',
    query: 'Adversarial Vendor Note',
  },
];

/**
 * Knowledge Base API Module
 * Endpoints:
 * - GET /api/knowledge/search?q={query}
 */
export const knowledgeApi = {
  async searchKnowledge(query) {
    const q = String(query || '').trim();
    const response = await apiClient.get('/api/knowledge/search', {
      params: { q },
    });
    const list = unwrapList(response.data, ['documents', 'results', 'items', 'data']);
    return list.map(normalizeKnowledgeDoc).filter(Boolean);
  },
};
