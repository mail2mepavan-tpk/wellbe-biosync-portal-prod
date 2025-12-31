// Front Desk Booking Payment Fix
// This fixes the cart format mismatch when processing payments

(function() {
    'use strict';
    
    console.log('Front Desk Booking Payment Fix loaded');
    
    // Store the original saveAndPayAppointment function
    const originalSaveAndPay = window.saveAndPayAppointment;
    
    // Override saveAndPayAppointment to use correct cart format
    window.saveAndPayAppointment = async function() {
        console.log('Enhanced saveAndPayAppointment called');
        
        // Try modal fields first, then fall back to regular fields
        const selectedService = document.getElementById('modalServiceSelect')?.value || document.getElementById('service')?.value;
        const selectedDate = document.getElementById('modalAppointmentDate')?.value || document.getElementById('date')?.value;
        const selectedTime = document.getElementById('modalAppointmentTime')?.value || document.getElementById('time')?.value;
        const selectedLocation = localStorage.getItem('userLocation') || document.getElementById('location')?.value || 'birmingham';
        const selectedProvider = document.getElementById('modalProviderSelect')?.value || document.getElementById('provider')?.value;
        
        console.log('Payment form values:', { selectedService, selectedDate, selectedTime, selectedLocation, selectedProvider });
        
        if (!selectedService) {
            alert('Please select a service');
            return;
        }
        
        if (!selectedDate || !selectedTime) {
            alert('Please select an appointment date and time');
            return;
        }
        
        if (!window.modalSelectedPatient) {
            alert('Please select a patient first');
            return;
        }
        
        try {
            // Get service details
            const { data: service } = await window.supabase
                .from('services')
                .select('*')
                .eq('id', selectedService)
                .single();
            
            // Use variation price if selected, otherwise use base service price
            console.log('Service found:', service);
            console.log('Selected variation:', window.modalSelectedVariation);
            const actualPrice = window.modalSelectedVariation?.price || parseFloat(service?.base_price) || parseFloat(service?.price) || 0;
            console.log('Actual price being used:', actualPrice);
            
            // Get provider details
            let providerData = null;
            if (selectedProvider) {
                const { data: provider } = await window.supabase
                    .from('staff')
                    .select('*')
                    .eq('id', selectedProvider)
                    .single();
                providerData = provider;
            }
            
            // Get patient details
            const { data: patient } = await window.supabase
                .from('master_patients')
                .select('*')
                .eq('id', window.modalSelectedPatient)
                .single();
            
            if (!patient) {
                alert('Patient not found');
                return;
            }
            
            // Create booking cart in the expected format
            const serviceForCart = {
                ...service,
                name: window.modalSelectedVariation ? 
                    `${service.name} - ${window.modalSelectedVariation.name || 'Type'}` : 
                    service.name,
                base_price: actualPrice
            };
            
            const bookingCart = [{
                service: serviceForCart,
                location: selectedLocation,
                date: selectedDate,
                time: selectedTime,
                price: actualPrice,
                provider: providerData
            }];
            
            // Create booking data
            const bookingData = {
                patient: {
                    id: patient.id,
                    first_name: patient.first_name,
                    last_name: patient.last_name,
                    email: patient.email || 'noemail@bewelllifestylecenters.com',
                    phone: patient.phone
                },
                selectedPaymentMethod: 'full'
            };
            
            // Create appointment first
            // Convert date and time to start_time and end_time
            const startTime = new Date(`${selectedDate}T${selectedTime}`);
            const endTime = new Date(startTime);
            endTime.setMinutes(endTime.getMinutes() + (service?.duration_minutes || 60));
            
            const appointmentData = {
                patient_id: window.modalSelectedPatient,
                service_key: selectedService,
                service_name: window.modalSelectedVariation ? 
                    `${service?.name} - ${window.modalSelectedVariation.name || 'Custom'}` : 
                    service?.name,
                start_time: startTime.toISOString(),
                end_time: endTime.toISOString(),
                location: selectedLocation,
                provider: selectedProvider || null,
                status: 'pending_payment',
                payment_status: 'pending',
                balance_due: actualPrice,
                created_at: new Date().toISOString()
            };
            
            const { data: appointment, error: appointmentError } = await window.supabase
                .from('appointments')
                .insert([appointmentData])
                .select()
                .single();
            
            if (appointmentError) {
                console.error('Error creating appointment:', appointmentError);
                alert('Error creating appointment: ' + appointmentError.message);
                return;
            }
            
            // Create Stripe checkout session with correct format
            const response = await fetch('/.netlify/functions/create-booking-checkout-session', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    bookingData: bookingData,
                    bookingCart: bookingCart,
                    appointmentId: appointment.id // Include for reference
                })
            });
            
            const result = await response.json();
            
            if (result.error) {
                console.error('Payment error:', result.error);
                alert('Error creating payment session: ' + result.error);
                
                // Delete the appointment if payment fails
                await window.supabase
                    .from('appointments')
                    .delete()
                    .eq('id', appointment.id);
                    
                return;
            }
            
            // Redirect to Stripe checkout
            if (result.url) {
                window.location.href = result.url;
            } else {
                throw new Error('No checkout URL received');
            }
            
        } catch (error) {
            console.error('Payment processing error:', error);
            alert('Error processing payment: ' + error.message);
        }
    };
    
    console.log('Payment fix installed');
})();