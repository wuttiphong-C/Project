// Inquiry Form Validation and Submission

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('inquiry-form');
    const submitBtn = document.getElementById('submit-btn');

    if (!form) return;

    // Form validation configuration
    const validationRules = {
        'subject': { errorId: 'subject-error', required: true },
        'message': { errorId: 'message-error', required: true },
        'customer-name': { errorId: 'name-error', required: true },
        'phone': { errorId: 'phone-error', required: true, validator: window.FormUtils.isValidPhoneNumber },
    };

    // Setup real-time validation
    window.FormUtils.setupFormValidation('inquiry-form', validationRules);

    // Form submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Clear all previous errors
        Object.values(validationRules).forEach(rule => {
            const errorEl = document.getElementById(rule.errorId);
            if (errorEl) errorEl.classList.add('hidden');
        });

        // Validate form
        let isValid = true;
        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        // Validate Subject
        if (!data.subject || data.subject.trim() === '') {
            window.FormUtils.showFieldError('subject', 'subject-error', 'Subject is required');
            isValid = false;
        }

        // Validate Message
        if (!data.message || data.message.trim() === '') {
            window.FormUtils.showFieldError('message', 'message-error', 'Message is required');
            isValid = false;
        }

        // Validate Customer Name
        if (!data.customer_name || data.customer_name.trim() === '') {
            window.FormUtils.showFieldError('customer-name', 'name-error', 'Name is required');
            isValid = false;
        }

        // Validate Phone
        if (!data.phone || data.phone.trim() === '') {
            window.FormUtils.showFieldError('phone', 'phone-error', 'Phone number is required');
            isValid = false;
        } else if (!window.FormUtils.isValidPhoneNumber(data.phone)) {
            window.FormUtils.showFieldError('phone', 'phone-error', 'Phone number must be 9-10 digits');
            isValid = false;
        }

        if (!isValid) {
            window.FormUtils.showToast('Please correct the errors above', 'error');
            return;
        }

        // Prepare submission data
        const submitData = {
            subject: data.subject,
            message: data.message,
            customer_name: data.customer_name,
            phone: data.phone,
        };

        // Submit form
        window.FormUtils.setButtonLoading('submit-btn', true);

        try {
            const response = await fetch('/api/inquiries', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(submitData),
            });

            if (response.ok) {
                const result = await response.json();
                // Show success message
                document.getElementById('success-message').classList.remove('hidden');
                form.reset();
                window.FormUtils.showToast('Inquiry sent successfully!', 'success');
                window.dispatchEvent(new CustomEvent('inquiry:submitted', { detail: result }));
                // Scroll to success message
                document.getElementById('success-message').scrollIntoView({ behavior: 'smooth' });
            } else {
                window.FormUtils.showToast('Failed to send inquiry. Please try again.', 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            window.FormUtils.showToast('An error occurred. Please try again.', 'error');
        } finally {
            window.FormUtils.setButtonLoading('submit-btn', false);
        }
    });
});
