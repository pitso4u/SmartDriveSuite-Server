import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Car, 
  Wrench, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calendar,
  Gauge
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [formData, setFormData] = useState({
    registration_number: '',
    vehicle_code: 'Code 08',
    make: '',
    model: '',
    year: new Date().getFullYear(),
    status: 'Active',
    current_km: 0,
    last_service_km: 0,
    next_service_km: 5000,
    service_interval_km: 5000
  });

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await endpoints.vehicles.getAll();
      const vehiclesData = response.data?.data || response.data || [];
      setVehicles(Array.isArray(vehiclesData) ? vehiclesData : []);
    } catch (error) {
      toast.error('Failed to fetch vehicles');
      console.error('Error fetching vehicles:', error);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingVehicle) {
        await endpoints.vehicles.update(editingVehicle.vehicle_id, formData);
        toast.success('Vehicle updated successfully');
      } else {
        await endpoints.vehicles.create(formData);
        toast.success('Vehicle created successfully');
      }
      setShowForm(false);
      setEditingVehicle(null);
      setFormData({
        registration_number: '',
        vehicle_code: 'Code 08',
        make: '',
        model: '',
        year: new Date().getFullYear(),
        status: 'Active',
        current_km: 0,
        last_service_km: 0,
        next_service_km: 5000,
        service_interval_km: 5000
      });
      fetchVehicles();
    } catch (error) {
      toast.error('Failed to save vehicle');
      console.error('Error saving vehicle:', error);
    }
  };

  const handleEdit = (vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      registration_number: vehicle.registration_number,
      vehicle_code: vehicle.vehicle_code,
      make: vehicle.make || '',
      model: vehicle.model || '',
      year: vehicle.year || new Date().getFullYear(),
      status: vehicle.status,
      current_km: vehicle.current_km,
      last_service_km: vehicle.last_service_km || 0,
      next_service_km: vehicle.next_service_km || 5000,
      service_interval_km: vehicle.service_interval_km || 5000
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this vehicle?')) {
      try {
        await endpoints.vehicles.delete(id);
        toast.success('Vehicle deleted successfully');
        fetchVehicles();
      } catch (error) {
        toast.error('Failed to delete vehicle');
        console.error('Error deleting vehicle:', error);
      }
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Active':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Maintenance':
        return <Wrench className="h-4 w-4 text-yellow-500" />;
      case 'Inactive':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <AlertTriangle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getMaintenanceStatus = (vehicle) => {
    const kmUntilService = vehicle.next_service_km - vehicle.current_km;
    if (kmUntilService <= 0) {
      return { status: 'overdue', color: 'text-red-600', icon: <AlertTriangle className="h-4 w-4" /> };
    } else if (kmUntilService <= 500) {
      return { status: 'due', color: 'text-yellow-600', icon: <AlertTriangle className="h-4 w-4" /> };
    } else {
      return { status: 'good', color: 'text-green-600', icon: <CheckCircle className="h-4 w-4" /> };
    }
  };

  const filteredVehicles = Array.isArray(vehicles) ? vehicles.filter(vehicle =>
    vehicle.registration_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vehicle.make?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    vehicle.model?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text">Vehicle Management</h1>
          <p className="text-textSecondary">Manage your driving school fleet</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Vehicle
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder="Search vehicles..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Vehicle Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Registration Number *
                </label>
                <input
                  type="text"
                  required
                  value={formData.registration_number}
                  onChange={(e) => setFormData({ ...formData, registration_number: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Vehicle Code *
                </label>
                <select
                  required
                  value={formData.vehicle_code}
                  onChange={(e) => setFormData({ ...formData, vehicle_code: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Code 08">Code 08</option>
                  <option value="Code 10">Code 10</option>
                  <option value="Code 14">Code 14</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Make</label>
                  <input
                    type="text"
                    value={formData.make}
                    onChange={(e) => setFormData({ ...formData, make: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Model</label>
                  <input
                    type="text"
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Year</label>
                <input
                  type="number"
                  min="1960"
                  max={new Date().getFullYear() + 1}
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Current KM</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.current_km}
                    onChange={(e) => setFormData({ ...formData, current_km: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Next Service KM</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.next_service_km}
                    onChange={(e) => setFormData({ ...formData, next_service_km: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingVehicle ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingVehicle(null);
                    setFormData({
                      registration_number: '',
                      vehicle_code: 'Code 08',
                      make: '',
                      model: '',
                      year: new Date().getFullYear(),
                      status: 'Active',
                      current_km: 0,
                      last_service_km: 0,
                      next_service_km: 5000,
                      service_interval_km: 5000
                    });
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vehicles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredVehicles.map((vehicle) => {
          const maintenanceStatus = getMaintenanceStatus(vehicle);
          const kmUntilService = vehicle.next_service_km - vehicle.current_km;
          
          return (
            <div key={vehicle.vehicle_id} className="bg-surface border border-border rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Car className="h-6 w-6 text-primary" />
                  <div>
                    <h3 className="font-semibold text-text">{vehicle.registration_number}</h3>
                    <p className="text-sm text-textSecondary">{vehicle.vehicle_code}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon(vehicle.status)}
                  <span className="text-sm text-textSecondary">{vehicle.status}</span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Make/Model:</span>
                  <span className="text-text">{vehicle.make} {vehicle.model}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Year:</span>
                  <span className="text-text">{vehicle.year}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Current KM:</span>
                  <span className="text-text">{vehicle.current_km.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Next Service:</span>
                  <span className="text-text">{vehicle.next_service_km.toLocaleString()} km</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4 p-2 bg-background rounded">
                <div className="flex items-center gap-2">
                  {maintenanceStatus.icon}
                  <span className={`text-sm font-medium ${maintenanceStatus.color}`}>
                    {kmUntilService > 0 ? `${kmUntilService} km to service` : 'Service overdue'}
                  </span>
                </div>
                <Gauge className="h-4 w-4 text-textSecondary" />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(vehicle)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(vehicle.vehicle_id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredVehicles.length === 0 && (
        <div className="text-center py-12">
          <Car className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No vehicles found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by adding your first vehicle'}
          </p>
        </div>
      )}
    </div>
  );
}
