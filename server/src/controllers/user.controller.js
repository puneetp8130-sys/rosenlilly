import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getCookieOptions = () => ({
  httpOnly: true,
  secure: config.nodeEnv === 'production',
  sameSite: config.nodeEnv === 'production' ? 'none' : 'lax',
  path: '/',
});

const sanitizeUser = (userDoc) => {
  if (!userDoc) return null;
  const obj = typeof userDoc.toObject === 'function' ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  delete obj.refreshToken;
  return obj;
};

const generateAccessAndRefreshTokens = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const accessToken = user.generateAccessToken();
  const refreshToken = user.generateRefreshToken();

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  return { accessToken, refreshToken };
};

const registerUser = asyncHandler(async (req, res) => {
  const rawName = req.body.name ?? req.body.fullname;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const email =
    typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || !email || !phone || !password) {
    throw new ApiError(400, 'All fields are required');
  }

  if (name.length < 2) {
    throw new ApiError(400, 'Name must be at least 2 characters');
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Email is invalid');
  }

  if (!/^\d{10,15}$/.test(phone.replace(/[\s+-]/g, ''))) {
    throw new ApiError(400, 'Please enter a valid phone number');
  }

  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  const existedUser = await User.findOne({
    $or: [{ email }, { phone }],
  });

  if (existedUser) {
    throw new ApiError(409, 'User with email or phone number already exists');
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: 'customer',
  });

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);
  const createdUser = sanitizeUser(await User.findById(user._id));

  if (!createdUser) {
    throw new ApiError(500, 'Something went wrong while registering the user');
  }

  const cookieOptions = getCookieOptions();

  return res
    .status(201)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        201,
        { user: createdUser, accessToken },
        'User registered successfully'
      )
    );
});

const loginUser = asyncHandler(async (req, res) => {
  const email =
    typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordValid = await user.isPasswordCorrect(password);

  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);
  const loggedInUser = sanitizeUser(await User.findById(user._id));
  const cookieOptions = getCookieOptions();

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', refreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        {
          user: loggedInUser,
          accessToken,
        },
        'User logged in successfully'
      )
    );
});

const logoutUser = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    {
      $unset: {
        refreshToken: 1,
      },
    },
    { new: true }
  );

  const cookieOptions = getCookieOptions();

  return res
    .status(200)
    .clearCookie('accessToken', cookieOptions)
    .clearCookie('refreshToken', cookieOptions)
    .json(new ApiResponse(200, {}, 'User logged out successfully'));
});

const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken =
    req.cookies?.refreshToken || req.body?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, 'Unauthorized request');
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(incomingRefreshToken, config.refreshTokenSecret);
  } catch (error) {
    throw new ApiError(401, error?.message || 'Invalid refresh token');
  }

  const user = await User.findById(decodedToken?._id).select('+refreshToken');

  if (!user) {
    throw new ApiError(401, 'Invalid refresh token');
  }

  if (incomingRefreshToken !== user.refreshToken) {
    throw new ApiError(401, 'Refresh token is expired or used');
  }

  const cookieOptions = getCookieOptions();
  const { accessToken, refreshToken: newRefreshToken } =
    await generateAccessAndRefreshTokens(user._id);

  return res
    .status(200)
    .cookie('accessToken', accessToken, cookieOptions)
    .cookie('refreshToken', newRefreshToken, cookieOptions)
    .json(
      new ApiResponse(
        200,
        { accessToken },
        'Access token refreshed'
      )
    );
});

const changeCurrentPassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    throw new ApiError(400, 'Old password and new password are required');
  }

  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordCorrect) {
    throw new ApiError(400, 'Invalid old password');
  }

  user.password = newPassword;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, 'Password changed successfully'));
});

const updateAccountDetails = asyncHandler(async (req, res) => {
  const rawName = req.body.name ?? req.body.fullname;
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  const email =
    typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const phone =
    typeof req.body.phone === 'string' ? req.body.phone.trim() : undefined;

  if (!name || !email) {
    throw new ApiError(400, 'Name and email are required');
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Email is invalid');
  }

  const existingEmail = await User.findOne({
    email,
    _id: { $ne: req.user._id },
  });
  if (existingEmail) {
    throw new ApiError(409, 'Email is already in use');
  }

  const updates = { name, email };
  if (phone !== undefined) {
    if (!phone || !/^\d{10,15}$/.test(phone.replace(/[\s+-]/g, ''))) {
      throw new ApiError(400, 'Please enter a valid phone number');
    }
    const existingPhone = await User.findOne({
      phone,
      _id: { $ne: req.user._id },
    });
    if (existingPhone) {
      throw new ApiError(409, 'Phone number is already in use');
    }
    updates.phone = phone;
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  return res
    .status(200)
    .json(
      new ApiResponse(200, sanitizeUser(user), 'Account details updated successfully')
    );
});

const getCurrentUser = asyncHandler(async (req, res) => {
  return res
    .status(200)
    .json(
      new ApiResponse(200, sanitizeUser(req.user), 'Current user fetched successfully')
    );
});

export {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  changeCurrentPassword,
  updateAccountDetails,
  getCurrentUser,
};
