import { get, post, del } from './client';

/**
 * Submit a document for embedding into the vector store.
 * @param {string} raw_text_from_frontend - Full text content of the document
 * @param {string} filename - Name to store the document under
 */
export const submitDoc = (raw_text_from_frontend, filename) =>
  post('/admin/submit-doc', { raw_text_from_frontend, filename });

/**
 * Delete a document and its vector embeddings from the store.
 * @param {string} filename
 */
export const deleteDoc = (filename) =>
  del('/admin/delete-doc', { filename });

/**
 * List all documents currently in the vector store.
 * @returns {Promise<{status: string, message: string[]}>}
 */
export const listDocs = () => get('/admin/doc-list');

/**
 * Retrieve the reconstructed text content of a specific document.
 * @param {string} filename
 * @returns {Promise<{status: string, message: string}>}
 */
export const getDocument = (filename) =>
  get(`/admin/document/${encodeURIComponent(filename)}`);
