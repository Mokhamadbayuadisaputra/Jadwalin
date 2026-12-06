import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

/**
 * Panel utama hanya boleh dibuka oleh admin yang sudah login.
 * Pemeriksaan dilakukan di server, jadi tidak bisa dilewati dari browser.
 */
export const load: PageServerLoad = ({ locals }) => {
	if (!locals.session || locals.user?.role !== 'admin') {
		redirect(307, '/login');
	}

	return {
		user: { name: locals.user.name, email: locals.user.email }
	};
};
