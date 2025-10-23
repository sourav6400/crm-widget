import './App.css';
import React, { useEffect, useReducer, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { Col, Row, Button, Form, Container, Alert, Table, Card, ListGroup, Spinner } from 'react-bootstrap';
import axios from 'axios';
import { initialstate } from './Reducer/reducer';
import reducer from './Reducer/reducer';
export const ZOHO = window.ZOHO;

function App() {
    const [isOnline, setIsOnline] = useState();
    const [state, dispatch] = useReducer(reducer, initialstate);
    const [Entity, setEntity] = useState();
    const [EntityId, setEntityId] = useState();
    const [contacts, setContacts] = useState([]);
    const [InvoiceItems, setInvoiceItems] = useState([]);
    const [selectedItems, setSelectedItems] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
    const [invoiceData, setInvoiceData] = useState({
        customerName: '',
        invoiceDate: new Date().toISOString().split('T')[0],
        dueDate: '',
        notes: '',
        terms: ''
    });

    const getRecordData = async (entity, entityId) => {
        axios.get("https://live.w3scloud.com/live/charles-fox/get-service-department-contacts.php", {
            params: {
                entityId: entityId
            }
        })
            .then(function (response) {
                console.log("Record Data: " + JSON.stringify(response.data.response));
                const contactNames = response.data.response.split(',').map(name => name.trim());
                setContacts(contactNames);
            })
            .catch(function (error) {
                console.error('Error fetching contacts:', error);
            });
    }

    const getInvoiceItems = () => {
        axios.get("https://live.w3scloud.com/live/charles-fox/get-invoice-items.php")
            .then(function (response) {
                setInvoiceItems(response.data.response.items);
            })
            .catch(function (error) {
                console.error('Error fetching invoice items:', error);
            });
    }

    useEffect(() => {
        ZOHO.embeddedApp.on("PageLoad", function (data) {
            console.log(data);
            setEntity(data.Entity);
            // setEntityId(data.EntityId);
            const entityIdValue = Array.isArray(data.EntityId) ? data.EntityId[0] : data.EntityId;
            setEntityId(entityIdValue);
            getRecordData(data.Entity, data.EntityId);
            getInvoiceItems();
            setIsOnline(navigator.onLine);
            ZOHO.CRM.UI.Resize({ height: "650", width: "600" }).then(function (data) {
            });
            dispatch({ type: "SETPAGE", payload: data.ButtonPosition });
            dispatch({ type: "SETENTITYID", payload: data.EntityId });
            dispatch({ type: "SETENTITYNAME", payload: data.Entity });
        });
        ZOHO.embeddedApp.init();
    }, [])
    // console.log("EntityId: " + EntityId);
    const handleAddItem = (item) => {
        const existingItem = selectedItems.find(i => i.item_id === item.item_id);
        if (!existingItem) {
            const rate = parseFloat(item.rate) || 0;
            const taxPercentage = parseFloat(item.tax_percentage) || 0;
            const subtotal = rate;
            const taxAmount = item.is_taxable ? (subtotal * taxPercentage / 100) : 0;

            setSelectedItems([...selectedItems, {
                ...item,
                quantity: 1,
                subtotal: subtotal,
                tax_amount: taxAmount,
                total: subtotal + taxAmount
            }]);
            setSearchQuery('');
            setShowSuggestions(false);
        }
    };

    const handleQuantityChange = (itemId, quantity) => {
        const qty = parseFloat(quantity) || 0;
        setSelectedItems(selectedItems.map(item => {
            if (item.item_id === itemId) {
                const rate = parseFloat(item.rate) || 0;
                const subtotal = rate * qty;
                const taxPercentage = parseFloat(item.tax_percentage) || 0;
                const taxAmount = item.is_taxable ? (subtotal * taxPercentage / 100) : 0;
                return {
                    ...item,
                    quantity: qty,
                    subtotal: subtotal,
                    tax_amount: taxAmount,
                    total: subtotal + taxAmount
                };
            }
            return item;
        }));
    };

    const handleRemoveItem = (itemId) => {
        setSelectedItems(selectedItems.filter(item => item.item_id !== itemId));
    };

    const calculateTotals = () => {
        const subtotal = selectedItems.reduce((sum, item) => sum + item.subtotal, 0);
        const tax = selectedItems.reduce((sum, item) => sum + item.tax_amount, 0);
        const total = subtotal + tax;
        return { subtotal, tax, total };
    };

    const handleInvoiceDataChange = (field, value) => {
        setInvoiceData({ ...invoiceData, [field]: value });
    };

    const handleCreateInvoice = (isDraft = false) => {
        setIsCreatingInvoice(true);

        const totals = calculateTotals();

        // Prepare line items for Zoho Invoice format
        const lineItems = selectedItems.map(item => ({
            item_id: item.item_id,
            name: item.name || item.item_name,
            description: item.description || '',
            rate: parseFloat(item.rate),
            quantity: parseFloat(item.quantity),
            tax_id: item.tax_id || '',
            tax_percentage: parseFloat(item.tax_percentage) || 0
        }));

        const invoicePayload = {
            customer_name: invoiceData.customerName,
            invoice_date: invoiceData.invoiceDate,
            due_date: invoiceData.dueDate,
            notes: invoiceData.notes,
            terms: invoiceData.terms,
            line_items: lineItems,
            subtotal: totals.subtotal,
            tax_total: totals.tax,
            total: totals.total,
            entity_id: EntityId,
            entity: Entity,
            is_draft: isDraft,
            custom_fields: {
                "Service Department ID": EntityId
            }
        };

        console.log('Creating invoice:', invoicePayload);

        axios.post("https://live.w3scloud.com/live/charles-fox/create-invoice.php", invoicePayload)
            .then(function (response) {
                setIsCreatingInvoice(false);
                console.log('Invoice created successfully:', response.data);

                if (response.data.status === 'success') {
                    alert(`Invoice ${isDraft ? 'draft saved' : 'created and sent'} successfully! Invoice Number: ${response.data.invoice_number}`);

                    // Reset form after successful creation
                    setSelectedItems([]);
                    setInvoiceData({
                        customerName: '',
                        invoiceDate: new Date().toISOString().split('T')[0],
                        dueDate: '',
                        notes: '',
                        terms: ''
                    });
                } else {
                    alert('Error creating invoice: ' + (response.data.message || 'Unknown error'));
                }
            })
            .catch(function (error) {
                setIsCreatingInvoice(false);
                console.error('Error creating invoice:', error);
                alert('Error creating invoice: ' + (error.response?.data?.message || error.message));
            });
    };

    const getFilteredItems = () => {
        if (!searchQuery.trim()) return [];

        const query = searchQuery.toLowerCase();
        return InvoiceItems.filter(item => {
            const itemName = (item.name || item.item_name || '').toLowerCase();
            return itemName.includes(query) && !selectedItems.some(i => i.item_id === item.item_id);
        }).slice(0, 10);
    };

    const filteredItems = getFilteredItems();
    const totals = calculateTotals();

    return (
        <>
            {state.page === "DetailView" &&
                <Container fluid>
                    {isOnline === false &&
                        <Alert variant="danger">
                            You're Offline Check Your Connection.
                        </Alert>
                    }

                    <Card className="mb-3">
                        {/* <Card.Header>
                            <h5>Create Invoice</h5>
                        </Card.Header> */}
                        <Card.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Customer Name <span className="text-danger">*</span></Form.Label>
                                        <Form.Select
                                            value={invoiceData.customerName}
                                            onChange={(e) => handleInvoiceDataChange('customerName', e.target.value)}
                                            required
                                        >
                                            <option value="">Select a customer</option>
                                            {contacts && contacts.length > 0 ? (
                                                contacts.map((contactName, index) => (
                                                    <option key={index} value={contactName}>
                                                        {contactName}
                                                    </option>
                                                ))
                                            ) : (
                                                <option value="" disabled>No contacts available</option>
                                            )}
                                        </Form.Select>
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Invoice Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={invoiceData.invoiceDate}
                                            onChange={(e) => handleInvoiceDataChange('invoiceDate', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Due Date</Form.Label>
                                        <Form.Control
                                            type="date"
                                            value={invoiceData.dueDate}
                                            onChange={(e) => handleInvoiceDataChange('dueDate', e.target.value)}
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <Card className="mb-3">
                        <Card.Header>
                            <h6>Available Items</h6>
                        </Card.Header>
                        <Card.Body>
                            <Form.Group className="position-relative">
                                <Form.Label>Search Items</Form.Label>
                                <Form.Control
                                    type="text"
                                    placeholder="Type to search for items..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value);
                                        setShowSuggestions(true);
                                    }}
                                    onFocus={() => setShowSuggestions(true)}
                                    onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                                />
                                {showSuggestions && searchQuery && filteredItems.length > 0 && (
                                    <ListGroup className="position-absolute w-100" style={{ zIndex: 1000, maxHeight: '300px', overflowY: 'auto' }}>
                                        {filteredItems.map((item) => (
                                            <ListGroup.Item
                                                key={item.item_id}
                                                action
                                                onClick={() => handleAddItem(item)}
                                                className="d-flex justify-content-between align-items-center"
                                            >
                                                <div>
                                                    <strong>{item.name || item.item_name}</strong>
                                                    <div className="small text-muted">
                                                        ${parseFloat(item.rate || 0).toFixed(2)} •
                                                        {item.is_taxable && item.tax_percentage > 0
                                                            ? ` ${item.tax_percentage}% ${item.tax_name || 'Tax'}`
                                                            : ' No Tax'}
                                                    </div>
                                                </div>
                                                <Button size="sm" variant="primary">Add</Button>
                                            </ListGroup.Item>
                                        ))}
                                    </ListGroup>
                                )}
                                {showSuggestions && searchQuery && filteredItems.length === 0 && (
                                    <ListGroup className="position-absolute w-100" style={{ zIndex: 1000 }}>
                                        <ListGroup.Item className="text-muted">
                                            No items found matching "{searchQuery}"
                                        </ListGroup.Item>
                                    </ListGroup>
                                )}
                            </Form.Group>
                        </Card.Body>
                    </Card>

                    {selectedItems.length > 0 && (
                        <Card className="mb-3">
                            <Card.Header>
                                <h6>Invoice Items</h6>
                            </Card.Header>
                            <Card.Body>
                                <Table striped bordered>
                                    <thead>
                                        <tr>
                                            <th>Item Name</th>
                                            <th style={{ width: '120px' }}>Quantity</th>
                                            <th>Rate</th>
                                            <th>Subtotal</th>
                                            <th>Tax</th>
                                            <th>Total</th>
                                            <th style={{ width: '80px' }}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {selectedItems.map((item) => (
                                            <tr key={item.item_id}>
                                                <td>{item.name || item.item_name}</td>
                                                <td>
                                                    <Form.Control
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={item.quantity}
                                                        onChange={(e) => handleQuantityChange(item.item_id, e.target.value)}
                                                    />
                                                </td>
                                                <td>${parseFloat(item.rate).toFixed(2)}</td>
                                                <td>${item.subtotal.toFixed(2)}</td>
                                                <td>
                                                    ${item.tax_amount.toFixed(2)}
                                                    {item.tax_percentage > 0 && ` (${item.tax_percentage}%)`}
                                                </td>
                                                <td><strong>${item.total.toFixed(2)}</strong></td>
                                                <td>
                                                    <Button
                                                        size="sm"
                                                        variant="danger"
                                                        onClick={() => handleRemoveItem(item.item_id)}
                                                    >
                                                        Remove
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr>
                                            <td colSpan="3" className="text-end"><strong>Subtotal:</strong></td>
                                            <td><strong>${totals.subtotal.toFixed(2)}</strong></td>
                                            <td colSpan="3"></td>
                                        </tr>
                                        <tr>
                                            <td colSpan="3" className="text-end"><strong>Total Tax:</strong></td>
                                            <td><strong>${totals.tax.toFixed(2)}</strong></td>
                                            <td colSpan="3"></td>
                                        </tr>
                                        <tr>
                                            <td colSpan="3" className="text-end"><strong>Grand Total:</strong></td>
                                            <td><strong>${totals.total.toFixed(2)}</strong></td>
                                            <td colSpan="3"></td>
                                        </tr>
                                    </tfoot>
                                </Table>
                            </Card.Body>
                        </Card>
                    )}

                    <Card className="mb-3">
                        <Card.Body>
                            <Row>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Notes</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            value={invoiceData.notes}
                                            onChange={(e) => handleInvoiceDataChange('notes', e.target.value)}
                                            placeholder="Add any notes for the customer"
                                        />
                                    </Form.Group>
                                </Col>
                                <Col md={6}>
                                    <Form.Group className="mb-3">
                                        <Form.Label>Terms & Conditions</Form.Label>
                                        <Form.Control
                                            as="textarea"
                                            rows={3}
                                            value={invoiceData.terms}
                                            onChange={(e) => handleInvoiceDataChange('terms', e.target.value)}
                                            placeholder="Add terms and conditions"
                                        />
                                    </Form.Group>
                                </Col>
                            </Row>
                        </Card.Body>
                    </Card>

                    <div className="text-end mb-3">
                        <Button
                            variant="secondary"
                            size="lg"
                            className="me-2"
                            onClick={() => handleCreateInvoice(true)}
                            disabled={selectedItems.length === 0 || !invoiceData.customerName || isCreatingInvoice}
                        >
                            {isCreatingInvoice ? <><Spinner animation="border" size="sm" /> Creating...</> : 'Save as Draft'}
                        </Button>
                        <Button
                            variant="success"
                            size="lg"
                            onClick={() => handleCreateInvoice(false)}
                            disabled={selectedItems.length === 0 || !invoiceData.customerName || isCreatingInvoice}
                        >
                            {isCreatingInvoice ? <><Spinner animation="border" size="sm" /> Creating...</> : 'Save and Send'}
                        </Button>
                    </div>
                </Container>
            }
        </>
    );
}

export default App;