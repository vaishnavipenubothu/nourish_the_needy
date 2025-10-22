// Mock Payment System
let currentPaymentData = null;

function showPaymentModal(orderData) {
    currentPaymentData = orderData;
    const modal = document.getElementById('paymentModal');
    const orderSummary = document.getElementById('orderSummary');
    const totalAmount = document.getElementById('totalAmount');
    
    // Display order summary
    orderSummary.innerHTML = orderData.items.map(item => `
        <div class="order-item">
            <span>${item.name} (${item.quantity}kg)</span>
            <span>₹${(item.price * item.quantity).toFixed(2)}</span>
        </div>
    `).join('');
    
    totalAmount.textContent = `₹${orderData.total.toFixed(2)}`;
    modal.style.display = 'block';
}

function selectPaymentMethod(method) {
    document.querySelectorAll('.payment-method').forEach(el => el.classList.remove('active'));
    document.querySelector(`[data-method="${method}"]`).classList.add('active');
    
    // Hide all payment forms
    document.querySelectorAll('.payment-form').forEach(el => el.style.display = 'none');
    
    // Show selected payment form
    document.getElementById(`${method}Form`).style.display = 'block';
}

function generateUPIQR() {
    const qrContainer = document.getElementById('qrCode');
    const amount = currentPaymentData.total;
    
    // Create real UPI payment string (but with demo merchant)
    const upiString = `upi://pay?pa=demo@paytm&pn=FarmFresh Marketplace&am=${amount.toFixed(2)}&cu=INR&tn=Order Payment - Demo Only`;
    
    // Generate real QR code using QR.js library
    qrContainer.innerHTML = `
        <div class="qr-code-real">
            <div id="qrCodeCanvas"></div>
            <p><strong>Scan to Pay ₹${amount.toFixed(2)}</strong></p>
            <p><small>Demo UPI ID: demo@paytm</small></p>
            <p><small style="color: #ff6b6b;">⚠️ This is for demo - No real money will be deducted</small></p>
            <button onclick="simulatePaymentSuccess()" class="btn btn-success" style="margin-top: 10px;">
                <i class="fas fa-check"></i> Simulate Payment Success
            </button>
        </div>
    `;
    
    // Generate actual QR code
    QRCode.toCanvas(document.getElementById('qrCodeCanvas'), upiString, {
        width: 200,
        margin: 2,
        color: {
            dark: '#000000',
            light: '#FFFFFF'
        }
    }, function (error) {
        if (error) {
            console.error('QR Code generation error:', error);
            qrContainer.innerHTML = `<p>Error generating QR code</p>`;
        }
    });
}

function simulatePaymentSuccess() {
    // This simulates what happens when user pays via UPI app
    const confirmation = document.getElementById('upiConfirmation');
    confirmation.style.display = 'block';
    confirmation.innerHTML = `
        <div class="upi-confirm success">
            <div class="payment-success-animation">
                <i class="fas fa-check-circle" style="color: #28a745; font-size: 3em;"></i>
                <h4>Payment Received!</h4>
            </div>
            <p><strong>Transaction ID:</strong> ${generateTransactionId()}</p>
            <p><strong>Amount:</strong> ₹${currentPaymentData.total.toFixed(2)}</p>
            <p><strong>Status:</strong> <span style="color: #28a745;">Success</span></p>
            <div class="order-details">
                <h5>Items Purchased:</h5>
                ${currentPaymentData.items.map(item => `
                    <p>• ${item.name} (${item.quantity}kg) - ₹${(item.price * item.quantity).toFixed(2)}</p>
                `).join('')}
            </div>
            <p style="color: #ff6b6b; font-weight: bold; margin-top: 15px;">
                ⚠️ Demo Transaction - No real money was charged
            </p>
            <button onclick="confirmUPIPayment()" class="btn btn-success" style="width: 100%; margin-top: 15px;">
                <i class="fas fa-check"></i> Complete Order
            </button>
        </div>
    `;
}

function generateTransactionId() {
    return 'TXN' + Date.now() + Math.random().toString(36).substr(2, 5).toUpperCase();
}

function confirmUPIPayment() {
    processPayment('upi');
}

function cancelUPIPayment() {
    document.getElementById('upiConfirmation').style.display = 'none';
    showNotification('Payment cancelled', 'info');
}

function processCardPayment() {
    const cardNumber = document.getElementById('cardNumber').value;
    const expiryDate = document.getElementById('expiryDate').value;
    const cvv = document.getElementById('cvv').value;
    const cardName = document.getElementById('cardName').value;
    
    if (!cardNumber || !expiryDate || !cvv || !cardName) {
        showNotification('Please fill all card details', 'error');
        return;
    }
    
    // Mock card validation
    if (cardNumber.length < 16) {
        showNotification('Invalid card number', 'error');
        return;
    }
    
    processPayment('card');
}

async function processPayment(method) {
    // Show processing
    const processingDiv = document.createElement('div');
    processingDiv.className = 'payment-processing';
    processingDiv.innerHTML = `
        <div class="processing-content">
            <div class="spinner"></div>
            <p>Processing payment...</p>
            <small>This is a mock payment - no real money will be charged</small>
        </div>
    `;
    document.body.appendChild(processingDiv);
    
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    try {
        // Create payment intent
        const paymentResponse = await fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: Math.round(currentPaymentData.total * 100) })
        });
        
        const paymentResult = await paymentResponse.json();
        
        if (!paymentResponse.ok || !paymentResult.success) {
            throw new Error(paymentResult.error || 'Failed to create payment');
        }
        
        // Process payment
        const processResponse = await fetch('/api/process-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                payment_intent_id: paymentResult.paymentIntent.id,
                cart_items: currentPaymentData.items.map(item => ({
                    crop_id: item.crop_id,
                    quantity: item.quantity,
                    price: item.price
                })),
                total_amount: currentPaymentData.total,
                payment_method: method
            })
        });
        
        const processResult = await processResponse.json();
        
        if (processResponse.ok && processResult.success) {
            // Remove processing indicator
            processingDiv.remove();
            
            // Show success
            showPaymentSuccess(method, processResult.order_id);
            
            // Close payment modal
            closeModal('paymentModal');
            
            // Reload cart
            if (typeof loadCart === 'function') {
                await loadCart();
                updateCartCount();
            }
        } else {
            throw new Error(processResult.error || 'Payment processing failed');
        }
    } catch (error) {
        processingDiv.remove();
        console.error('Error during payment:', error);
        showNotification('Payment failed: ' + error.message, 'error');
    }
}

function showPaymentSuccess(method, orderId) {
    const successModal = document.createElement('div');
    successModal.className = 'modal';
    successModal.style.display = 'block';
    successModal.innerHTML = `
        <div class="modal-content payment-success">
            <div class="success-header">
                <i class="fas fa-check-circle"></i>
                <h2>Payment Successful!</h2>
            </div>
            <div class="success-body">
                <p><strong>Order ID:</strong> #${orderId}</p>
                <p><strong>Amount:</strong> ₹${currentPaymentData.total.toFixed(2)}</p>
                <p><strong>Payment Method:</strong> ${method.toUpperCase()}</p>
                <p><strong>Status:</strong> Confirmed</p>
                <div class="order-summary">
                    <h4>Items Purchased:</h4>
                    ${currentPaymentData.items.map(item => `
                        <p>${item.name} (${item.quantity}kg) - ₹${(item.price * item.quantity).toFixed(2)}</p>
                    `).join('')}
                </div>
                <p class="mock-notice">
                    <i class="fas fa-info-circle"></i>
                    This is a mock payment - No real money was charged
                </p>
            </div>
            <div class="success-footer">
                <button onclick="this.closest('.modal').remove()" class="btn btn-primary">
                    <i class="fas fa-check"></i> Continue Shopping
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(successModal);
    
    // Auto remove after 10 seconds
    setTimeout(() => {
        if (successModal.parentNode) {
            successModal.remove();
        }
    }, 10000);
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Format card number input
function formatCardNumber(input) {
    let value = input.value.replace(/\s/g, '').replace(/[^0-9]/gi, '');
    let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
    input.value = formattedValue;
}

// Format expiry date
function formatExpiryDate(input) {
    let value = input.value.replace(/\D/g, '');
    if (value.length >= 2) {
        value = value.substring(0, 2) + '/' + value.substring(2, 4);
    }
    input.value = value;
}