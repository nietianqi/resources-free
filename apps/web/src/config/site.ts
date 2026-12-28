export const site = {
  /** Working title. Change it here and it changes everywhere. */
  name: 'Nookade',
  /** Person or studio behind the site, for the About page. */
  maker: import.meta.env.PUBLIC_MAKER_NAME || '',
  contact: import.meta.env.PUBLIC_CONTACT_EMAIL || '',
  analyticsToken: import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN || '',
  eventsEndpoint: import.meta.env.PUBLIC_EVENTS_ENDPOINT || '',
  /** Games per page on list and category pages. */
  pageSize: 48,
};
